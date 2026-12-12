import { Router } from 'express';
import { z } from 'zod';
import { getPrisma } from '../db/prisma.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

const router = Router();

router.use(requireAuth, requireRole('ADMIN'));

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

router.get('/users', async (_req, res, next) => {
  try {
    const prisma = getPrisma();
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        authProvider: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(users);
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/role', async (req, res, next) => {
  try {
    const body = z
      .object({ role: z.enum(['SPECTATOR', 'OPERATOR', 'ADMIN']) })
      .parse(req.body);
    const prisma = getPrisma();
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { role: body.role },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        authProvider: true,
        createdAt: true,
      },
    });
    res.json(user);
  } catch (err) {
    next(err);
  }
});

router.get('/promos', async (_req, res, next) => {
  try {
    const prisma = getPrisma();
    const list = await prisma.promoCode.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(list);
  } catch (err) {
    next(err);
  }
});

router.post('/promos', async (req, res, next) => {
  try {
    const body = z
      .object({
        code: z.string().min(2).max(40),
        discountType: z.enum(['PERCENTAGE', 'FIXED']),
        discountValue: z.number().int().min(1),
        maxUses: z.number().int().min(1).default(100),
        validUntil: z.string().datetime().optional(),
      })
      .parse(req.body);

    const prisma = getPrisma();
    const promo = await prisma.promoCode.create({
      data: {
        code: body.code.trim().toUpperCase(),
        discountType: body.discountType,
        discountValue: body.discountValue,
        maxUses: body.maxUses,
        validUntil: body.validUntil ? new Date(body.validUntil) : null,
      },
    });
    res.status(201).json(promo);
  } catch (err) {
    next(err);
  }
});

router.get('/vouchers', async (_req, res, next) => {
  try {
    const prisma = getPrisma();
    const list = await prisma.voucher.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(list);
  } catch (err) {
    next(err);
  }
});

router.post('/vouchers', async (req, res, next) => {
  try {
    const body = z
      .object({
        code: z.string().min(2).max(40),
        initialAmountCents: z.number().int().min(100),
        validUntil: z.string().datetime().optional(),
      })
      .parse(req.body);

    const prisma = getPrisma();
    const voucher = await prisma.voucher.create({
      data: {
        code: body.code.trim().toUpperCase(),
        initialAmountCents: body.initialAmountCents,
        remainingAmountCents: body.initialAmountCents,
        validUntil: body.validUntil ? new Date(body.validUntil) : null,
      },
    });
    res.status(201).json(voucher);
  } catch (err) {
    next(err);
  }
});

router.post('/subscription-plans', async (req, res, next) => {
  try {
    const body = z
      .object({
        name: z.string().min(2).max(100),
        description: z.string().min(2).max(500),
        totalEntries: z.number().int().min(1).max(100),
        priceCents: z.number().int().min(0),
      })
      .parse(req.body);

    const prisma = getPrisma();
    const plan = await prisma.subscriptionPlan.create({ data: body });
    res.status(201).json(plan);
  } catch (err) {
    next(err);
  }
});

async function buildRevenueReport(query: Record<string, unknown>) {
  const prisma = getPrisma();
  const theaterId = query.theaterId ? String(query.theaterId) : undefined;
  const showId = query.showId ? String(query.showId) : undefined;

  const reservations = await prisma.reservation.findMany({
    where: {
      ...(showId ? { performance: { showId } } : {}),
      ...(theaterId ? { performance: { hall: { theaterId } } } : {}),
    },
    include: {
      performance: {
        include: {
          show: true,
          hall: { include: { theater: true } },
        },
      },
      tickets: true,
    },
  });

  let totalRevenueCents = 0;
  let stripeRevenueCents = 0;
  let boxOfficeRevenueCents = 0;
  let refundedCents = 0;
  let totalTicketsSold = 0;
  let pendingBoxOfficeCount = 0;

  const showMap = new Map<
    string,
    { showId: string; titleIt: string; titleEn: string; ticketsSold: number; revenueCents: number }
  >();
  const theaterMap = new Map<
    string,
    { theaterId: string; theaterName: string; ticketsSold: number; revenueCents: number }
  >();

  for (const r of reservations) {
    if (r.status === 'CONFIRMED') {
      totalRevenueCents += r.totalCents;
      if (r.paymentMethod === 'STRIPE') stripeRevenueCents += r.totalCents;
      if (r.paymentMethod === 'BOX_OFFICE') boxOfficeRevenueCents += r.totalCents;
      const ticketCount = r.tickets.length;
      totalTicketsSold += ticketCount;

      const s = r.performance.show;
      const sAgg = showMap.get(s.id) || {
        showId: s.id,
        titleIt: s.titleIt,
        titleEn: s.titleEn,
        ticketsSold: 0,
        revenueCents: 0,
      };
      sAgg.ticketsSold += ticketCount;
      sAgg.revenueCents += r.totalCents;
      showMap.set(s.id, sAgg);

      const th = r.performance.hall.theater;
      const tAgg = theaterMap.get(th.id) || {
        theaterId: th.id,
        theaterName: th.name,
        ticketsSold: 0,
        revenueCents: 0,
      };
      tAgg.ticketsSold += ticketCount;
      tAgg.revenueCents += r.totalCents;
      theaterMap.set(th.id, tAgg);
    } else if (r.status === 'REFUNDED') {
      refundedCents += r.totalCents;
    } else if (r.status === 'AWAITING_BOX_OFFICE') {
      pendingBoxOfficeCount += 1;
    }
  }

  return {
    summary: {
      totalRevenueCents,
      stripeRevenueCents,
      boxOfficeRevenueCents,
      refundedCents,
      totalTicketsSold,
      totalReservations: reservations.length,
      pendingBoxOfficeCount,
    },
    byShow: Array.from(showMap.values()),
    byTheater: Array.from(theaterMap.values()),
    reservations,
  };
}

router.get('/reports/revenue', async (req, res, next) => {
  try {
    const report = await buildRevenueReport(req.query);
    res.json({
      summary: report.summary,
      byShow: report.byShow,
      byTheater: report.byTheater,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/reports/revenue/export', async (req, res, next) => {
  try {
    const report = await buildRevenueReport(req.query);
    const lines = [
      [
        'OrderCode',
        'Show',
        'Theater',
        'Status',
        'PaymentMethod',
        'Tickets',
        'TotalEUR',
      ]
        .map(escapeCsvCell)
        .join(','),
      ...report.reservations.map((r) =>
        [
          r.orderCode,
          r.performance.show.titleIt,
          r.performance.hall.theater.name,
          r.status,
          r.paymentMethod,
          r.tickets.length,
          (r.totalCents / 100).toFixed(2),
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="report-incassi-teatro.csv"'
    );
    res.send(lines.join('\n'));
  } catch (err) {
    next(err);
  }
});

router.get('/dev-emails', async (_req, res, next) => {
  try {
    const prisma = getPrisma();
    const emails = await prisma.devEmailLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json(emails);
  } catch (err) {
    next(err);
  }
});

export default router;
