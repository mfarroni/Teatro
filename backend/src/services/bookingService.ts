import crypto from 'node:crypto';
import type { PaymentMethod, TicketNamingMode } from '@prisma/client';
import { getPrisma } from '../db/prisma.js';
import { AppError } from '../middlewares/errorHandler.js';
import { paymentProvider } from '../providers/paymentProvider.js';
import { notificationProvider } from '../providers/notificationProvider.js';

export const LOCK_DURATION_MINUTES = 15;
export const REFUND_WINDOW_DAYS = 10;

export async function cleanupExpiredLocks() {
  const prisma = getPrisma();
  await prisma.seatLock.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });
}

export async function getSeatPriceMapForPerformance(performanceId: string) {
  const prisma = getPrisma();
  const perf = await prisma.performance.findUnique({
    where: { id: performanceId },
    include: {
      hall: {
        include: {
          sectors: true,
          seats: { orderBy: [{ gridY: 'asc' }, { gridX: 'asc' }] },
          theater: true,
        },
      },
      show: true,
      sectorPrices: true,
      reservedSeats: true,
    },
  });

  if (!perf) {
    throw new AppError('Replica non trovata', 404);
  }

  const customPriceMap = new Map(
    perf.sectorPrices.map((sp) => [sp.sectorId, sp.priceCents])
  );
  const sectorMap = new Map(
    perf.hall.sectors.map((sec) => [
      sec.id,
      {
        ...sec,
        effectivePriceCents: customPriceMap.get(sec.id) ?? sec.basePrice,
      },
    ])
  );

  return { perf, sectorMap };
}

export async function lockSeatsForPerformance(params: {
  performanceId: string;
  seatIds: string[];
  lockSessionId?: string;
}) {
  const prisma = getPrisma();
  await cleanupExpiredLocks();

  if (params.seatIds.length === 0) {
    throw new AppError('Seleziona almeno un posto', 400);
  }

  const uniqueSeatIds = Array.from(new Set(params.seatIds));
  const sessionId =
    params.lockSessionId || `lock_${crypto.randomBytes(10).toString('hex')}`;
  const expiresAt = new Date(Date.now() + LOCK_DURATION_MINUTES * 60 * 1000);

  const { perf, sectorMap } = await getSeatPriceMapForPerformance(params.performanceId);
  const perfReservedSet = new Set(perf.reservedSeats.map((r) => r.seatId));

  const seats = perf.hall.seats.filter((s) => uniqueSeatIds.includes(s.id));
  if (seats.length !== uniqueSeatIds.length) {
    throw new AppError('Uno o più posti non appartengono a questa sala', 400);
  }

  for (const s of seats) {
    if (s.isAdminReserved || perfReservedSet.has(s.id)) {
      throw new AppError(
        `Il posto ${s.rowLabel}${s.seatNumber} è riservato dall'amministrazione`,
        409
      );
    }
  }

  await prisma.$transaction(async (tx) => {
    // Rilascia eventuali vecchi lock della stessa sessione per questa replica
    await tx.seatLock.deleteMany({
      where: {
        performanceId: params.performanceId,
        lockSessionId: sessionId,
      },
    });

    // Verifica biglietti attivi già emessi o riservati al botteghino
    const existingTickets = await tx.ticket.findMany({
      where: {
        performanceId: params.performanceId,
        seatId: { in: uniqueSeatIds },
        isActive: true,
      },
    });
    if (existingTickets.length > 0) {
      throw new AppError('Uno o più posti selezionati sono già occupati', 409);
    }

    // Verifica lock attivi di altri utenti
    const conflictingLocks = await tx.seatLock.findMany({
      where: {
        performanceId: params.performanceId,
        seatId: { in: uniqueSeatIds },
        expiresAt: { gt: new Date() },
      },
    });
    if (conflictingLocks.length > 0) {
      throw new AppError(
        'Uno o più posti sono temporaneamente bloccati da un altro spettatore',
        409
      );
    }

    // Crea i nuovi lock
    for (const seatId of uniqueSeatIds) {
      await tx.seatLock.create({
        data: {
          performanceId: params.performanceId,
          seatId,
          lockSessionId: sessionId,
          expiresAt,
        },
      });
    }
  });

  const subtotalCents = seats.reduce((sum, s) => {
    const sec = sectorMap.get(s.sectorId);
    return sum + (sec?.effectivePriceCents ?? 0);
  }, 0);

  return {
    lockSessionId: sessionId,
    expiresAt: expiresAt.toISOString(),
    seatIds: uniqueSeatIds,
    subtotalCents,
  };
}

export async function validateDiscountCode(params: {
  performanceId: string;
  seatIds: string[];
  code: string;
  userId?: string;
}) {
  const prisma = getPrisma();
  const normalized = params.code.trim().toUpperCase();
  const { perf, sectorMap } = await getSeatPriceMapForPerformance(params.performanceId);

  const selectedSeats = perf.hall.seats.filter((s) => params.seatIds.includes(s.id));
  if (selectedSeats.length === 0) {
    throw new AppError('Nessun posto valido selezionato', 400);
  }

  const seatPrices = selectedSeats
    .map((s) => sectorMap.get(s.sectorId)?.effectivePriceCents ?? 0)
    .sort((a, b) => b - a);
  const subtotalCents = seatPrices.reduce((a, b) => a + b, 0);

  // 1. PromoCode
  const promo = await prisma.promoCode.findUnique({ where: { code: normalized } });
  if (promo && promo.isActive) {
    if (promo.validUntil && promo.validUntil < new Date()) {
      throw new AppError('Codice promozionale scaduto', 400);
    }
    if (promo.usedCount >= promo.maxUses) {
      throw new AppError('Codice promozionale esaurito', 400);
    }
    const discountCents =
      promo.discountType === 'PERCENTAGE'
        ? Math.min(subtotalCents, Math.round((subtotalCents * promo.discountValue) / 100))
        : Math.min(subtotalCents, promo.discountValue);

    return {
      valid: true,
      type: 'PROMO_CODE' as const,
      code: promo.code,
      discountCents,
      finalTotalCents: Math.max(0, subtotalCents - discountCents),
      message: `Codice promo applicato (-${promo.discountValue}${
        promo.discountType === 'PERCENTAGE' ? '%' : '¢'
      })`,
    };
  }

  // 2. Voucher
  const voucher = await prisma.voucher.findUnique({ where: { code: normalized } });
  if (voucher && voucher.isActive) {
    if (voucher.validUntil && voucher.validUntil < new Date()) {
      throw new AppError('Voucher scaduto', 400);
    }
    if (voucher.remainingAmountCents <= 0) {
      throw new AppError('Voucher con credito esaurito', 400);
    }
    const discountCents = Math.min(subtotalCents, voucher.remainingAmountCents);
    return {
      valid: true,
      type: 'VOUCHER' as const,
      code: voucher.code,
      discountCents,
      finalTotalCents: Math.max(0, subtotalCents - discountCents),
      message: `Voucher applicato`,
    };
  }

  // 3. Abbonamento (UserSubscription)
  const sub = await prisma.userSubscription.findUnique({ where: { code: normalized } });
  if (sub) {
    if (params.userId && sub.userId !== params.userId) {
      throw new AppError('Abbonamento intestato a un altro utente', 403);
    }
    if (sub.expiresAt < new Date()) {
      throw new AppError('Abbonamento scaduto', 400);
    }
    if (sub.remainingEntries <= 0) {
      throw new AppError('Ingressi abbonamento esauriti', 400);
    }
    const entriesToUse = Math.min(sub.remainingEntries, seatPrices.length);
    const discountCents = seatPrices
      .slice(0, entriesToUse)
      .reduce((acc, p) => acc + p, 0);

    return {
      valid: true,
      type: 'SUBSCRIPTION' as const,
      code: sub.code,
      discountCents,
      finalTotalCents: Math.max(0, subtotalCents - discountCents),
      message: `Abbonamento applicato (${entriesToUse} ingressi scalati)`,
    };
  }

  throw new AppError('Codice sconto, voucher o abbonamento non valido', 404);
}

export async function createReservationOrder(params: {
  performanceId: string;
  lockSessionId: string;
  seatIds: string[];
  namingMode: TicketNamingMode;
  paymentMethod: PaymentMethod;
  userId?: string;
  userEmail?: string;
  guestInfo?: { email: string; firstName: string; lastName: string };
  groupLeaderName?: { firstName: string; lastName: string };
  seatHolders?: Array<{ seatId: string; firstName: string; lastName: string }>;
  promoCode?: string;
}) {
  const prisma = getPrisma();
  await cleanupExpiredLocks();

  if (!params.userId && !params.guestInfo) {
    throw new AppError('Dati ospite obbligatori per prenotare senza account', 400);
  }

  const { perf, sectorMap } = await getSeatPriceMapForPerformance(params.performanceId);
  const uniqueSeatIds = Array.from(new Set(params.seatIds));
  const seats = perf.hall.seats.filter((s) => uniqueSeatIds.includes(s.id));

  if (seats.length !== uniqueSeatIds.length || seats.length === 0) {
    throw new AppError('Posti selezionati non validi', 400);
  }

  let discountInfo: Awaited<ReturnType<typeof validateDiscountCode>> | null = null;
  if (params.promoCode) {
    discountInfo = await validateDiscountCode({
      performanceId: params.performanceId,
      seatIds: uniqueSeatIds,
      code: params.promoCode,
      userId: params.userId,
    });
  }

  const subtotalCents = seats.reduce(
    (sum, s) => sum + (sectorMap.get(s.sectorId)?.effectivePriceCents ?? 0),
    0
  );
  const discountCents = discountInfo ? discountInfo.discountCents : 0;
  const totalCents = Math.max(0, subtotalCents - discountCents);

  const orderCode = `ORD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const guestAccessToken = params.userId
    ? null
    : crypto.randomBytes(16).toString('hex');

  const initialStatus =
    params.paymentMethod === 'BOX_OFFICE'
      ? 'AWAITING_BOX_OFFICE'
      : totalCents === 0
        ? 'CONFIRMED'
        : 'PENDING_PAYMENT';

  let stripeClientSecret: string | undefined;
  let stripePaymentIntentId: string | undefined;

  if (params.paymentMethod === 'STRIPE' && totalCents > 0) {
    const intent = await paymentProvider.createPaymentIntent({
      amountCents: totalCents,
      orderCode,
    });
    stripeClientSecret = intent.clientSecret;
    stripePaymentIntentId = intent.paymentIntentId;
  }

  const holderMap = new Map(
    (params.seatHolders || []).map((h) => [h.seatId, h])
  );

  const reservation = await prisma.$transaction(async (tx) => {
    // 1. Verifica che i lock siano attivi e appartengano alla sessione
    const activeLocks = await tx.seatLock.findMany({
      where: {
        performanceId: params.performanceId,
        seatId: { in: uniqueSeatIds },
        lockSessionId: params.lockSessionId,
        expiresAt: { gt: new Date() },
      },
    });
    if (activeLocks.length !== uniqueSeatIds.length) {
      throw new AppError(
        'Il blocco temporaneo di 15 minuti è scaduto o non valido. Seleziona nuovamente i posti.',
        409
      );
    }

    // 2. Verifica assenza biglietti attivi
    const taken = await tx.ticket.findMany({
      where: {
        performanceId: params.performanceId,
        seatId: { in: uniqueSeatIds },
        isActive: true,
      },
    });
    if (taken.length > 0) {
      throw new AppError('Uno o più posti risultano già prenotati', 409);
    }

    // 3. Scala promo / voucher / abbonamento atomicamente
    let promoCodeUsed: string | null = null;
    let voucherCodeUsed: string | null = null;
    let subscriptionIdUsed: string | null = null;

    if (discountInfo) {
      if (discountInfo.type === 'PROMO_CODE') {
        await tx.promoCode.update({
          where: { code: discountInfo.code },
          data: { usedCount: { increment: 1 } },
        });
        promoCodeUsed = discountInfo.code;
      } else if (discountInfo.type === 'VOUCHER') {
        await tx.voucher.update({
          where: { code: discountInfo.code },
          data: { remainingAmountCents: { decrement: discountInfo.discountCents } },
        });
        voucherCodeUsed = discountInfo.code;
      } else if (discountInfo.type === 'SUBSCRIPTION') {
        const sub = await tx.userSubscription.findUnique({
          where: { code: discountInfo.code },
        });
        if (!sub) throw new AppError('Abbonamento non trovato', 404);
        const entriesUsed = Math.min(sub.remainingEntries, seats.length);
        await tx.userSubscription.update({
          where: { id: sub.id },
          data: { remainingEntries: { decrement: entriesUsed } },
        });
        subscriptionIdUsed = sub.id;
      }
    }

    // 4. Crea Reservation + Tickets
    const created = await tx.reservation.create({
      data: {
        orderCode,
        performanceId: params.performanceId,
        userId: params.userId || null,
        guestEmail: params.guestInfo?.email || null,
        guestFirstName: params.guestInfo?.firstName || null,
        guestLastName: params.guestInfo?.lastName || null,
        guestAccessToken,
        namingMode: params.namingMode,
        paymentMethod: params.paymentMethod,
        status: initialStatus,
        subtotalCents,
        discountCents,
        totalCents,
        promoCodeUsed,
        voucherCodeUsed,
        subscriptionIdUsed,
        stripePaymentIntentId: stripePaymentIntentId || null,
        purchasedAt: initialStatus === 'CONFIRMED' ? new Date() : null,
        tickets: {
          create: seats.map((seat) => {
            const seatPrice =
              sectorMap.get(seat.sectorId)?.effectivePriceCents ?? 0;
            const holder =
              params.namingMode === 'GROUP_LEADER'
                ? params.groupLeaderName || {
                    firstName: params.guestInfo?.firstName || 'Capogruppo',
                    lastName: params.guestInfo?.lastName || 'Ospite',
                  }
                : holderMap.get(seat.id) || {
                    firstName: params.guestInfo?.firstName || 'Spettatore',
                    lastName: params.guestInfo?.lastName || seat.seatNumber,
                  };
            const ticketCode = `TKT-${crypto
              .randomBytes(5)
              .toString('hex')
              .toUpperCase()}`;
            return {
              performanceId: params.performanceId,
              seatId: seat.id,
              ticketCode,
              qrPayload: JSON.stringify({
                ticketCode,
                orderCode,
                performanceId: params.performanceId,
                seat: `${seat.rowLabel}${seat.seatNumber}`,
              }),
              holderFirstName: holder.firstName,
              holderLastName: holder.lastName,
              pricePaidCents: seatPrice,
              isActive: true,
            };
          }),
        },
      },
      include: {
        performance: { include: { show: true, hall: { include: { theater: true } } } },
        tickets: { include: { seat: { include: { sector: true } } } },
      },
    });

    // 5. Rilascia i lock temporanei perché i posti ora sono nei biglietti attivi
    await tx.seatLock.deleteMany({
      where: {
        performanceId: params.performanceId,
        lockSessionId: params.lockSessionId,
      },
    });

    return created;
  });

  const targetEmail = params.userEmail || params.guestInfo?.email;
  if (reservation.status === 'AWAITING_BOX_OFFICE') {
    await notificationProvider.notifyUserAndEmail({
      userId: params.userId,
      email: targetEmail,
      title: `Prenotazione Botteghino ${reservation.orderCode}`,
      message: `I tuoi posti per "${perf.show.titleIt}" sono riservati fino all'inizio dello spettacolo. Presenta il codice ${reservation.orderCode} al botteghino per completare il pagamento.`,
      type: 'BOOKING_BOX_OFFICE',
    });
  } else if (reservation.status === 'CONFIRMED') {
    await notificationProvider.notifyUserAndEmail({
      userId: params.userId,
      email: targetEmail,
      title: `Biglietti confermati ${reservation.orderCode}`,
      message: `I tuoi biglietti per "${perf.show.titleIt}" sono pronti.`,
      type: 'BOOKING_CONFIRMED',
    });
  }

  return {
    reservation,
    stripeClientSecret,
  };
}

export async function confirmStripeReservation(params: {
  orderCode: string;
  paymentIntentId: string;
  userId?: string;
  guestToken?: string;
}) {
  const prisma = getPrisma();
  const order = await prisma.reservation.findUnique({
    where: { orderCode: params.orderCode },
    include: {
      user: true,
      performance: { include: { show: true, hall: { include: { theater: true } } } },
      tickets: { include: { seat: { include: { sector: true } } } },
    },
  });

  if (!order) {
    throw new AppError('Ordine non trovato', 404);
  }

  // Verifica ownership (anti-IDOR)
  if (order.userId) {
    if (params.userId !== order.userId) {
      throw new AppError('Accesso non autorizzato a questo ordine', 403);
    }
  } else if (order.guestAccessToken !== params.guestToken) {
    throw new AppError('Token ospite non valido', 403);
  }

  if (order.status === 'CONFIRMED') {
    return order;
  }

  const ok = await paymentProvider.verifyPaymentIntent(params.paymentIntentId);
  if (!ok) {
    throw new AppError('Pagamento Stripe non confermato', 402);
  }

  const updated = await prisma.reservation.update({
    where: { id: order.id },
    data: {
      status: 'CONFIRMED',
      stripePaymentIntentId: params.paymentIntentId,
      purchasedAt: new Date(),
    },
    include: {
      performance: { include: { show: true, hall: { include: { theater: true } } } },
      tickets: { include: { seat: { include: { sector: true } } } },
    },
  });

  await notificationProvider.notifyUserAndEmail({
    userId: order.userId,
    email: order.user?.email || order.guestEmail,
    title: `Pagamento confermato ${order.orderCode}`,
    message: `Pagamento ricevuto via Stripe per "${order.performance.show.titleIt}". I tuoi biglietti QR sono disponibili.`,
    type: 'PAYMENT_CONFIRMED',
  });

  return updated;
}

export async function refundReservation(params: {
  orderCode: string;
  actorUserId?: string;
  actorRole?: string;
  guestToken?: string;
  channelOverride?: PaymentMethod;
}) {
  const prisma = getPrisma();
  const order = await prisma.reservation.findUnique({
    where: { orderCode: params.orderCode },
    include: {
      user: true,
      performance: { include: { show: true, hall: { include: { theater: true } } } },
      tickets: { include: { seat: { include: { sector: true } } } },
    },
  });

  if (!order) {
    throw new AppError('Ordine non trovato', 404);
  }

  const isPrivileged =
    params.actorRole === 'ADMIN' || params.actorRole === 'OPERATOR';

  if (!isPrivileged) {
    if (order.userId) {
      if (params.actorUserId !== order.userId) {
        throw new AppError('Non puoi annullare un ordine altrui', 403);
      }
    } else if (order.guestAccessToken !== params.guestToken) {
      throw new AppError('Token ospite non valido', 403);
    }
  }

  if (order.status === 'REFUNDED' || order.status === 'CANCELLED') {
    throw new AppError('Ordine già annullato o rimborsato', 400);
  }

  const now = new Date();
  if (now >= order.performance.startsAt) {
    throw new AppError(
      'Non è possibile annullare o richiedere rimborso dopo l’inizio dello spettacolo',
      400
    );
  }

  // Regola dei 10 giorni dalla data di acquisto
  const referencePurchaseDate = order.purchasedAt || order.createdAt;
  const deadline = new Date(
    referencePurchaseDate.getTime() + REFUND_WINDOW_DAYS * 24 * 60 * 60 * 1000
  );
  if (now > deadline) {
    throw new AppError(
      `Il rimborso può essere richiesto solo entro ${REFUND_WINDOW_DAYS} giorni dalla data di acquisto`,
      400
    );
  }

  // Stesso canale del pagamento
  const refundChannel: PaymentMethod = order.paymentMethod;
  let nextStatus: 'CANCELLED' | 'REFUNDED' = 'CANCELLED';

  if (order.status === 'CONFIRMED') {
    if (order.paymentMethod === 'STRIPE' && order.totalCents > 0 && order.stripePaymentIntentId) {
      await paymentProvider.refundPayment(
        order.stripePaymentIntentId,
        order.totalCents
      );
    }
    nextStatus = 'REFUNDED';
  } else if (order.status === 'AWAITING_BOX_OFFICE') {
    nextStatus = 'CANCELLED';
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.ticket.updateMany({
      where: { reservationId: order.id },
      data: { isActive: false },
    });

    return tx.reservation.update({
      where: { id: order.id },
      data: {
        status: nextStatus,
        refundedAt: new Date(),
        refundChannel,
      },
      include: {
        performance: { include: { show: true, hall: { include: { theater: true } } } },
        tickets: { include: { seat: { include: { sector: true } } } },
      },
    });
  });

  await notificationProvider.notifyUserAndEmail({
    userId: order.userId,
    email: order.user?.email || order.guestEmail,
    title: `Annullamento / Rimborso ${order.orderCode}`,
    message: `La prenotazione ${order.orderCode} è stata annullata (${nextStatus}) tramite canale ${refundChannel}.`,
    type: 'ORDER_REFUNDED',
  });

  return updated;
}
