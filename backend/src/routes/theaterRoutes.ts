import { Router } from 'express';
import { z } from 'zod';
import { getPrisma } from '../db/prisma.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { AppError } from '../middlewares/errorHandler.js';

const router = Router();

const safeImageSchema = z
  .string()
  .max(2_500_000)
  .refine(
    (val) =>
      val.startsWith('https://') ||
      val.startsWith('http://') ||
      /^data:image\/(png|jpeg|jpg|webp|gif);base64,/.test(val),
    { message: 'Formato immagine o URL non consentito' }
  );

const theaterSchema = z.object({
  name: z.string().min(2).max(120),
  city: z.string().min(2).max(80),
  address: z.string().min(3).max(200),
  description: z.string().max(1000).optional().nullable(),
  phone: z.string().max(40).optional().nullable(),
  email: z.string().email().optional().nullable(),
});

const hallSchema = z.object({
  name: z.string().min(1).max(100),
  rowsCount: z.number().int().min(1).max(30).default(6),
  colsCount: z.number().int().min(1).max(40).default(10),
  mapImageUrl: safeImageSchema.optional().nullable(),
  accessibilityNotes: z.string().max(500).optional().nullable(),
});

const saveMapSchema = z.object({
  rowsCount: z.number().int().min(1).max(30),
  colsCount: z.number().int().min(1).max(40),
  mapImageUrl: safeImageSchema.optional().nullable(),
  sectors: z
    .array(
      z.object({
        name: z.string().min(1).max(60),
        color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        basePrice: z.number().int().min(0),
      })
    )
    .min(1),
  seats: z
    .array(
      z.object({
        rowLabel: z.string().min(1).max(8),
        seatNumber: z.string().min(1).max(8),
        gridX: z.number().int().min(0),
        gridY: z.number().int().min(0),
        sectorName: z.string().min(1),
        isAccessible: z.boolean().default(false),
        isAdminReserved: z.boolean().default(false),
      })
    )
    .min(1),
});

router.get('/theaters', async (_req, res, next) => {
  try {
    const prisma = getPrisma();
    const theaters = await prisma.theater.findMany({
      include: { halls: { orderBy: { name: 'asc' } } },
      orderBy: { name: 'asc' },
    });
    res.json(theaters);
  } catch (err) {
    next(err);
  }
});

router.get('/halls/:hallId', async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const hall = await prisma.hall.findUnique({
      where: { id: req.params.hallId },
      include: {
        theater: true,
        sectors: true,
        seats: { orderBy: [{ gridY: 'asc' }, { gridX: 'asc' }] },
      },
    });
    if (!hall) throw new AppError('Sala non trovata', 404);
    res.json(hall);
  } catch (err) {
    next(err);
  }
});

router.post(
  '/admin/theaters',
  requireAuth,
  requireRole('ADMIN'),
  async (req, res, next) => {
    try {
      const data = theaterSchema.parse(req.body);
      const prisma = getPrisma();
      const theater = await prisma.theater.create({ data });
      res.status(201).json(theater);
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/admin/theaters/:id',
  requireAuth,
  requireRole('ADMIN'),
  async (req, res, next) => {
    try {
      const data = theaterSchema.partial().parse(req.body);
      const prisma = getPrisma();
      const theater = await prisma.theater.update({
        where: { id: req.params.id },
        data,
      });
      res.json(theater);
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/admin/theaters/:id',
  requireAuth,
  requireRole('ADMIN'),
  async (req, res, next) => {
    try {
      const prisma = getPrisma();
      await prisma.theater.delete({ where: { id: req.params.id } });
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/admin/theaters/:theaterId/halls',
  requireAuth,
  requireRole('ADMIN'),
  async (req, res, next) => {
    try {
      const data = hallSchema.parse(req.body);
      const prisma = getPrisma();
      const theater = await prisma.theater.findUnique({
        where: { id: req.params.theaterId },
      });
      if (!theater) throw new AppError('Teatro non trovato', 404);

      const hall = await prisma.$transaction(async (tx) => {
        const createdHall = await tx.hall.create({
          data: {
            theaterId: theater.id,
            name: data.name,
            rowsCount: data.rowsCount,
            colsCount: data.colsCount,
            capacity: data.rowsCount * data.colsCount,
            mapImageUrl: data.mapImageUrl || null,
            accessibilityNotes: data.accessibilityNotes || null,
          },
        });

        const platea = await tx.sector.create({
          data: {
            hallId: createdHall.id,
            name: 'Platea',
            color: '#be123c',
            basePrice: 3000,
          },
        });

        const seatsToCreate = [];
        for (let r = 0; r < data.rowsCount; r++) {
          for (let c = 0; c < data.colsCount; c++) {
            seatsToCreate.push({
              hallId: createdHall.id,
              sectorId: platea.id,
              rowLabel: String.fromCharCode(65 + (r % 26)),
              seatNumber: String(c + 1),
              gridX: c,
              gridY: r,
              isAccessible: false,
              isAdminReserved: false,
            });
          }
        }
        await tx.seat.createMany({ data: seatsToCreate });

        return tx.hall.findUnique({
          where: { id: createdHall.id },
          include: { sectors: true, seats: true },
        });
      });

      res.status(201).json(hall);
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/admin/halls/:hallId/map',
  requireAuth,
  requireRole('ADMIN'),
  async (req, res, next) => {
    try {
      const body = saveMapSchema.parse(req.body);
      const prisma = getPrisma();
      const hallId = req.params.hallId;

      const hall = await prisma.hall.findUnique({ where: { id: hallId } });
      if (!hall) throw new AppError('Sala non trovata', 404);

      const updated = await prisma.$transaction(async (tx) => {
        // Verifica che non ci siano biglietti attivi se si rigenerano i posti
        const activeTicketsCount = await tx.ticket.count({
          where: {
            seat: { hallId },
            isActive: true,
          },
        });

        if (activeTicketsCount === 0) {
          await tx.seat.deleteMany({ where: { hallId } });
          await tx.sector.deleteMany({ where: { hallId } });

          const sectorByName = new Map<string, string>();
          for (const sec of body.sectors) {
            const createdSec = await tx.sector.create({
              data: {
                hallId,
                name: sec.name,
                color: sec.color,
                basePrice: sec.basePrice,
              },
            });
            sectorByName.set(sec.name, createdSec.id);
          }

          await tx.seat.createMany({
            data: body.seats.map((s) => {
              const sectorId = sectorByName.get(s.sectorName);
              if (!sectorId) {
                throw new AppError(`Settore sconosciuto: ${s.sectorName}`, 400);
              }
              return {
                hallId,
                sectorId,
                rowLabel: s.rowLabel,
                seatNumber: s.seatNumber,
                gridX: s.gridX,
                gridY: s.gridY,
                isAccessible: s.isAccessible,
                isAdminReserved: s.isAdminReserved,
              };
            }),
          });
        } else {
          // Se esistono biglietti attivi, aggiorna in-place attributi dei posti e prezzi settori
          const existingSectors = await tx.sector.findMany({ where: { hallId } });
          const secByName = new Map(existingSectors.map((s) => [s.name, s]));
          for (const sec of body.sectors) {
            const existing = secByName.get(sec.name);
            if (existing) {
              await tx.sector.update({
                where: { id: existing.id },
                data: { color: sec.color, basePrice: sec.basePrice },
              });
            } else {
              const created = await tx.sector.create({
                data: { hallId, ...sec },
              });
              secByName.set(created.name, created);
            }
          }
          for (const s of body.seats) {
            const sec = secByName.get(s.sectorName);
            if (!sec) continue;
            await tx.seat.updateMany({
              where: { hallId, gridX: s.gridX, gridY: s.gridY },
              data: {
                sectorId: sec.id,
                isAccessible: s.isAccessible,
                isAdminReserved: s.isAdminReserved,
              },
            });
          }
        }

        return tx.hall.update({
          where: { id: hallId },
          data: {
            rowsCount: body.rowsCount,
            colsCount: body.colsCount,
            capacity: body.seats.length,
            mapImageUrl: body.mapImageUrl ?? null,
          },
          include: {
            theater: true,
            sectors: true,
            seats: { orderBy: [{ gridY: 'asc' }, { gridX: 'asc' }] },
          },
        });
      });

      res.json(updated);
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/admin/halls/:hallId/image',
  requireAuth,
  requireRole('ADMIN'),
  async (req, res, next) => {
    try {
      const body = z.object({ imageDataUrl: safeImageSchema }).parse(req.body);
      const prisma = getPrisma();
      const hall = await prisma.hall.update({
        where: { id: req.params.hallId },
        data: { mapImageUrl: body.imageDataUrl },
      });
      res.json({ mapImageUrl: hall.mapImageUrl });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
