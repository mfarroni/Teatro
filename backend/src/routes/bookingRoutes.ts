import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { getPrisma } from '../db/prisma.js';
import { optionalAuth, requireAuth } from '../middlewares/auth.js';
import { AppError } from '../middlewares/errorHandler.js';
import {
  confirmStripeReservation,
  createReservationOrder,
  lockSeatsForPerformance,
  refundReservation,
  validateDiscountCode,
} from '../services/bookingService.js';
import { paymentProvider } from '../providers/paymentProvider.js';

const router = Router();

router.post('/performances/:performanceId/lock', async (req, res, next) => {
  try {
    const body = z
      .object({
        seatIds: z.array(z.string().min(1)).min(1).max(20),
        lockSessionId: z.string().optional(),
      })
      .parse(req.body);

    const result = await lockSeatsForPerformance({
      performanceId: req.params.performanceId,
      seatIds: body.seatIds,
      lockSessionId: body.lockSessionId,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.delete(
  '/performances/:performanceId/lock/:lockSessionId',
  async (req, res, next) => {
    try {
      const prisma = getPrisma();
      const result = await prisma.seatLock.deleteMany({
        where: {
          performanceId: req.params.performanceId,
          lockSessionId: req.params.lockSessionId,
        },
      });
      res.json({ released: result.count });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/bookings/validate-code', optionalAuth, async (req, res, next) => {
  try {
    const body = z
      .object({
        performanceId: z.string().min(1),
        seatIds: z.array(z.string().min(1)).min(1),
        code: z.string().min(1).max(60),
      })
      .parse(req.body);

    const result = await validateDiscountCode({
      ...body,
      userId: req.authUser?.userId,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/bookings', optionalAuth, async (req, res, next) => {
  try {
    const body = z
      .object({
        performanceId: z.string().min(1),
        lockSessionId: z.string().min(1),
        seatIds: z.array(z.string().min(1)).min(1).max(20),
        namingMode: z.enum(['INDIVIDUAL', 'GROUP_LEADER']),
        paymentMethod: z.enum(['STRIPE', 'BOX_OFFICE']),
        guestInfo: z
          .object({
            email: z.string().email(),
            firstName: z.string().min(1).max(80),
            lastName: z.string().min(1).max(80),
          })
          .optional(),
        groupLeaderName: z
          .object({
            firstName: z.string().min(1).max(80),
            lastName: z.string().min(1).max(80),
          })
          .optional(),
        seatHolders: z
          .array(
            z.object({
              seatId: z.string().min(1),
              firstName: z.string().min(1).max(80),
              lastName: z.string().min(1).max(80),
            })
          )
          .optional(),
        promoCode: z.string().max(60).optional(),
      })
      .parse(req.body);

    const result = await createReservationOrder({
      ...body,
      userId: req.authUser?.userId,
      userEmail: req.authUser?.email,
    });

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/bookings/:orderCode/confirm-stripe', optionalAuth, async (req, res, next) => {
  try {
    const body = z
      .object({
        paymentIntentId: z.string().min(1),
        guestToken: z.string().optional(),
      })
      .parse(req.body);

    const updated = await confirmStripeReservation({
      orderCode: req.params.orderCode,
      paymentIntentId: body.paymentIntentId,
      userId: req.authUser?.userId,
      guestToken: body.guestToken,
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.post('/webhooks/stripe', async (req, res, next) => {
  try {
    const signature = req.headers['stripe-signature'];
    if (!signature || typeof signature !== 'string') {
      throw new AppError('Firma webhook Stripe mancante', 400);
    }

    const rawBody = req.body as Buffer;
    const event = paymentProvider.verifyWebhookSignature(rawBody, signature);

    if (event.type === 'payment_intent.succeeded') {
      const intent = event.data.object as { id: string; metadata?: { orderCode?: string } };
      if (intent.metadata?.orderCode) {
        const prisma = getPrisma();
        await prisma.reservation.updateMany({
          where: {
            orderCode: intent.metadata.orderCode,
            status: 'PENDING_PAYMENT',
          },
          data: { status: 'CONFIRMED', purchasedAt: new Date() },
        });
      }
    }

    res.json({ received: true });
  } catch (err) {
    next(err);
  }
});

router.get('/bookings/my', requireAuth, async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const list = await prisma.reservation.findMany({
      where: { userId: req.authUser!.userId },
      include: {
        performance: { include: { show: true, hall: { include: { theater: true } } } },
        tickets: { include: { seat: { include: { sector: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(list);
  } catch (err) {
    next(err);
  }
});

router.get('/bookings/order/:orderCode', optionalAuth, async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const order = await prisma.reservation.findUnique({
      where: { orderCode: req.params.orderCode },
      include: {
        performance: { include: { show: true, hall: { include: { theater: true } } } },
        tickets: { include: { seat: { include: { sector: true } } } },
      },
    });
    if (!order) throw new AppError('Ordine non trovato', 404);

    const isPrivileged =
      req.authUser?.role === 'ADMIN' || req.authUser?.role === 'OPERATOR';

    if (!isPrivileged) {
      if (order.userId) {
        if (order.userId !== req.authUser?.userId) {
          throw new AppError('Accesso negato a questo ordine', 403);
        }
      } else if (order.guestAccessToken !== req.query.token) {
        throw new AppError('Token ospite mancante o non valido', 403);
      }
    }

    res.json(order);
  } catch (err) {
    next(err);
  }
});

router.post('/bookings/:orderCode/refund', optionalAuth, async (req, res, next) => {
  try {
    const body = z
      .object({ guestToken: z.string().optional() })
      .parse(req.body || {});

    const updated = await refundReservation({
      orderCode: req.params.orderCode,
      actorUserId: req.authUser?.userId,
      actorRole: req.authUser?.role,
      guestToken: body.guestToken,
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// Abbonamenti pubblici & utente
router.get('/subscriptions/plans', async (_req, res, next) => {
  try {
    const prisma = getPrisma();
    const plans = await prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { priceCents: 'asc' },
    });
    res.json(plans);
  } catch (err) {
    next(err);
  }
});

router.get('/subscriptions/my', requireAuth, async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const subs = await prisma.userSubscription.findMany({
      where: { userId: req.authUser!.userId },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(subs);
  } catch (err) {
    next(err);
  }
});

router.post('/subscriptions/purchase', requireAuth, async (req, res, next) => {
  try {
    const body = z.object({ planId: z.string().min(1) }).parse(req.body);
    const prisma = getPrisma();
    const plan = await prisma.subscriptionPlan.findUnique({
      where: { id: body.planId },
    });
    if (!plan || !plan.isActive) {
      throw new AppError('Piano abbonamento non disponibile', 404);
    }

    const code = `SUB-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
    const created = await prisma.userSubscription.create({
      data: {
        code,
        userId: req.authUser!.userId,
        planId: plan.id,
        remainingEntries: plan.totalEntries,
        totalEntries: plan.totalEntries,
        expiresAt,
      },
      include: { plan: true },
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

export default router;
