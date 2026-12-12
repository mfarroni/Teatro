import { Router } from 'express';
import { z } from 'zod';
import { getPrisma } from '../db/prisma.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { AppError } from '../middlewares/errorHandler.js';
import {
  cleanupExpiredLocks,
  getSeatPriceMapForPerformance,
} from '../services/bookingService.js';

const router = Router();

const showSchema = z.object({
  titleIt: z.string().min(1).max(160),
  titleEn: z.string().min(1).max(160),
  descriptionIt: z.string().min(1).max(4000),
  descriptionEn: z.string().min(1).max(4000),
  genre: z.string().min(1).max(80),
  durationMinutes: z.number().int().min(10).max(600),
  director: z.string().max(120).optional().nullable(),
  castInfo: z.string().max(500).optional().nullable(),
  posterUrl: z.string().max(1000).optional().nullable(),
});

const performanceSchema = z.object({
  showId: z.string().min(1),
  hallId: z.string().min(1),
  startsAt: z.string().datetime(),
  sectorPrices: z
    .array(
      z.object({
        sectorId: z.string().min(1),
        priceCents: z.number().int().min(0),
      })
    )
    .optional(),
});

router.get('/shows', async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const { search, theaterId, city, genre, accessibleOnly } = req.query;

    const shows = await prisma.show.findMany({
      where: {
        ...(genre ? { genre: String(genre) } : {}),
        ...(search
          ? {
              OR: [
                { titleIt: { contains: String(search), mode: 'insensitive' } },
                { titleEn: { contains: String(search), mode: 'insensitive' } },
                { director: { contains: String(search), mode: 'insensitive' } },
                { castInfo: { contains: String(search), mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        performances: {
          where: { isActive: true },
          orderBy: { startsAt: 'asc' },
          include: {
            hall: {
              include: {
                theater: true,
                seats: { where: { isAccessible: true }, select: { id: true } },
              },
            },
            sectorPrices: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const filtered = shows.filter((show) => {
      if (!theaterId && !city && accessibleOnly !== 'true') return true;
      return show.performances.some((p) => {
        const matchTheater = !theaterId || p.hall.theaterId === String(theaterId);
        const matchCity = !city || p.hall.theater.city === String(city);
        const matchAcc =
          accessibleOnly !== 'true' || p.hall.seats.length > 0;
        return matchTheater && matchCity && matchAcc;
      });
    });

    res.json(filtered);
  } catch (err) {
    next(err);
  }
});

router.get('/shows/:id', async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const show = await prisma.show.findUnique({
      where: { id: req.params.id },
      include: {
        performances: {
          where: { isActive: true },
          orderBy: { startsAt: 'asc' },
          include: {
            hall: { include: { theater: true } },
            sectorPrices: true,
          },
        },
      },
    });
    if (!show) throw new AppError('Spettacolo non trovato', 404);
    res.json(show);
  } catch (err) {
    next(err);
  }
});

router.get('/performances/:performanceId/seats', async (req, res, next) => {
  try {
    await cleanupExpiredLocks();
    const prisma = getPrisma();
    const { perf, sectorMap } = await getSeatPriceMapForPerformance(
      req.params.performanceId
    );

    const activeLocks = await prisma.seatLock.findMany({
      where: {
        performanceId: perf.id,
        expiresAt: { gt: new Date() },
      },
    });
    const lockMap = new Map(activeLocks.map((l) => [l.seatId, l]));

    const activeTickets = await prisma.ticket.findMany({
      where: { performanceId: perf.id, isActive: true },
      include: { reservation: { select: { status: true } } },
    });
    const ticketMap = new Map(activeTickets.map((t) => [t.seatId, t]));
    const perfReservedSet = new Set(perf.reservedSeats.map((r) => r.seatId));

    const seats = perf.hall.seats.map((seat) => {
      const sector = sectorMap.get(seat.sectorId);
      const ticket = ticketMap.get(seat.id);
      const lock = lockMap.get(seat.id);

      let status:
        | 'AVAILABLE'
        | 'LOCKED_BY_OTHER'
        | 'SOLD'
        | 'ADMIN_RESERVED'
        | 'BOX_OFFICE_RESERVED' = 'AVAILABLE';

      if (seat.isAdminReserved || perfReservedSet.has(seat.id)) {
        status = 'ADMIN_RESERVED';
      } else if (ticket) {
        status =
          ticket.reservation.status === 'AWAITING_BOX_OFFICE'
            ? 'BOX_OFFICE_RESERVED'
            : 'SOLD';
      } else if (lock) {
        status = 'LOCKED_BY_OTHER';
      }

      return {
        ...seat,
        sector,
        status,
        priceCents: sector?.effectivePriceCents ?? 0,
        lockedUntil: lock ? lock.expiresAt.toISOString() : null,
      };
    });

    res.json({
      performance: {
        id: perf.id,
        showId: perf.showId,
        hallId: perf.hallId,
        startsAt: perf.startsAt,
        isActive: perf.isActive,
        show: perf.show,
      },
      hall: perf.hall,
      theater: perf.hall.theater,
      sectors: Array.from(sectorMap.values()),
      seats,
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/admin/shows',
  requireAuth,
  requireRole('ADMIN'),
  async (req, res, next) => {
    try {
      const data = showSchema.parse(req.body);
      const prisma = getPrisma();
      const show = await prisma.show.create({ data });
      res.status(201).json(show);
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/admin/shows/:id',
  requireAuth,
  requireRole('ADMIN'),
  async (req, res, next) => {
    try {
      const data = showSchema.partial().parse(req.body);
      const prisma = getPrisma();
      const show = await prisma.show.update({
        where: { id: req.params.id },
        data,
      });
      res.json(show);
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/admin/shows/:id',
  requireAuth,
  requireRole('ADMIN'),
  async (req, res, next) => {
    try {
      const prisma = getPrisma();
      await prisma.show.delete({ where: { id: req.params.id } });
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/admin/performances',
  requireAuth,
  requireRole('ADMIN'),
  async (req, res, next) => {
    try {
      const body = performanceSchema.parse(req.body);
      const prisma = getPrisma();
      const perf = await prisma.performance.create({
        data: {
          showId: body.showId,
          hallId: body.hallId,
          startsAt: new Date(body.startsAt),
          sectorPrices: body.sectorPrices
            ? {
                create: body.sectorPrices.map((sp) => ({
                  sectorId: sp.sectorId,
                  priceCents: sp.priceCents,
                })),
              }
            : undefined,
        },
        include: { sectorPrices: true },
      });
      res.status(201).json(perf);
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/admin/performances/:performanceId/reserved-seats',
  requireAuth,
  requireRole('ADMIN'),
  async (req, res, next) => {
    try {
      const body = z
        .object({ seatId: z.string().min(1), reserved: z.boolean() })
        .parse(req.body);
      const prisma = getPrisma();

      if (body.reserved) {
        await prisma.performanceReservedSeat.upsert({
          where: {
            performanceId_seatId: {
              performanceId: req.params.performanceId,
              seatId: body.seatId,
            },
          },
          update: {},
          create: {
            performanceId: req.params.performanceId,
            seatId: body.seatId,
          },
        });
      } else {
        await prisma.performanceReservedSeat.deleteMany({
          where: {
            performanceId: req.params.performanceId,
            seatId: body.seatId,
          },
        });
      }

      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
