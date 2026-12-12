import { Router } from 'express';
import { getPrisma } from '../db/prisma.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { AppError } from '../middlewares/errorHandler.js';
import { notificationProvider } from '../providers/notificationProvider.js';
import { refundReservation } from '../services/bookingService.js';

const router = Router();

router.use(requireAuth, requireRole('OPERATOR', 'ADMIN'));

router.get('/bookings', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const prisma = getPrisma();

    const list = await prisma.reservation.findMany({
      where: q
        ? {
            OR: [
              { orderCode: { contains: q, mode: 'insensitive' } },
              { guestEmail: { contains: q, mode: 'insensitive' } },
              { guestLastName: { contains: q, mode: 'insensitive' } },
              { user: { email: { contains: q, mode: 'insensitive' } } },
              {
                tickets: {
                  some: { ticketCode: { contains: q, mode: 'insensitive' } },
                },
              },
            ],
          }
        : undefined,
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
        performance: { include: { show: true, hall: { include: { theater: true } } } },
        tickets: { include: { seat: { include: { sector: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    res.json(list);
  } catch (err) {
    next(err);
  }
});

router.post('/bookings/:orderCode/confirm-payment', async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const order = await prisma.reservation.findUnique({
      where: { orderCode: req.params.orderCode },
      include: {
        user: true,
        performance: { include: { show: true } },
      },
    });
    if (!order) throw new AppError('Ordine non trovato', 404);

    if (order.status !== 'AWAITING_BOX_OFFICE') {
      throw new AppError(
        'Solo le prenotazioni in attesa di pagamento al botteghino possono essere incassate',
        400
      );
    }

    const updated = await prisma.reservation.update({
      where: { id: order.id },
      data: {
        status: 'CONFIRMED',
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
      title: `Pagamento botteghino confermato ${order.orderCode}`,
      message: `L'operatore ha registrato il pagamento al botteghino per "${order.performance.show.titleIt}".`,
      type: 'BOX_OFFICE_PAID',
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.post('/bookings/:orderCode/refund', async (req, res, next) => {
  try {
    const updated = await refundReservation({
      orderCode: req.params.orderCode,
      actorUserId: req.authUser!.userId,
      actorRole: req.authUser!.role,
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.post('/tickets/:ticketCode/checkin', async (req, res, next) => {
  try {
    const rawCode = decodeURIComponent(req.params.ticketCode).trim();
    let ticketCode = rawCode;
    if (rawCode.startsWith('{')) {
      try {
        const parsed = JSON.parse(rawCode) as { ticketCode?: string };
        if (parsed.ticketCode) ticketCode = parsed.ticketCode;
      } catch {
        // Fallback to raw code
      }
    }

    const prisma = getPrisma();

    const result = await prisma.$transaction(async (tx) => {
      const ticket = await tx.ticket.findUnique({
        where: { ticketCode },
        include: {
          seat: { include: { sector: true } },
          reservation: {
            include: {
              performance: { include: { show: true, hall: { include: { theater: true } } } },
            },
          },
        },
      });

      if (!ticket) {
        throw new AppError('Biglietto non trovato', 404);
      }
      if (!ticket.isActive || ticket.reservation.status !== 'CONFIRMED') {
        throw new AppError(
          `Biglietto non valido per l'ingresso (stato ordine: ${ticket.reservation.status})`,
          400
        );
      }

      // Check-in atomico: aggiorna solo se isCheckedIn == false
      const updatedCount = await tx.ticket.updateMany({
        where: { id: ticket.id, isCheckedIn: false },
        data: { isCheckedIn: true, checkedInAt: new Date() },
      });

      if (updatedCount.count === 0) {
        throw new AppError('Biglietto già validato all’ingresso!', 409);
      }

      const refreshed = await tx.ticket.findUnique({
        where: { id: ticket.id },
        include: { seat: { include: { sector: true } } },
      });

      return { ticket: refreshed, reservation: ticket.reservation };
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
