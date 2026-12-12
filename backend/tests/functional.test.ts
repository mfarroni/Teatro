import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { initDatabase, closeDatabase, getPrisma } from '../src/db/prisma.js';
import { ensureSchemaAndSeed } from '../src/db/localPushAndSeed.js';
import { createApp } from '../src/app.js';

let app: ReturnType<typeof createApp>;
let adminToken = '';
let operatorToken = '';
let spectatorToken = '';
let createdTheaterId = '';
let createdHallId = '';
let createdShowId = '';
let createdPerfId = '';
let createdOrderStripe = '';
let createdOrderBoxOffice = '';
let createdTicketCode = '';

describe('Suite Funzionale — Piattaforma Prenotazioni Teatrali (TF-01..TF-18)', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await initDatabase('memory://');
    await ensureSchemaAndSeed(false);
    app = createApp();

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@palcoreale.it', password: 'Admin123!' });
    adminToken = adminLogin.body.token;

    const opLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'operatore@palcoreale.it', password: 'Operator123!' });
    operatorToken = opLogin.body.token;

    const specLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'spettatore@palcoreale.it', password: 'Spettatore123!' });
    spectatorToken = specLogin.body.token;
  }, 30000);

  afterAll(async () => {
    await closeDatabase();
  });

  it('TF-01: Registrazione, login e profilo utente Spettatore', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      email: 'nuovo.spettatore@example.com',
      password: 'Password123!',
      firstName: 'Chiara',
      lastName: 'Neri',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.user.role).toBe('SPECTATOR');
    expect(reg.body.token).toBeTruthy();

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('nuovo.spettatore@example.com');
  });

  it('TF-02: Login OAuth Google simulato in locale', async () => {
    const res = await request(app).post('/api/auth/oauth/google').send({
      email: 'google.user@example.com',
      firstName: 'Anna',
      lastName: 'Bianchi',
    });
    expect(res.status).toBe(200);
    expect(res.body.user.authProvider).toBe('GOOGLE');
    expect(res.body.token).toBeTruthy();
  });

  it('TF-03: Admin crea Teatro, Sala e configura mappa con settori, disabili, immagine e posti riservati', async () => {
    const thRes = await request(app)
      .post('/api/admin/theaters')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Teatro Massimo Test',
        city: 'Torino',
        address: 'Via Roma 1',
      });
    expect(thRes.status).toBe(201);
    createdTheaterId = thRes.body.id;

    const hallRes = await request(app)
      .post(`/api/admin/theaters/${createdTheaterId}/halls`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Sala Aurea', rowsCount: 3, colsCount: 4 });
    expect(hallRes.status).toBe(201);
    createdHallId = hallRes.body.id;

    const seats = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        seats.push({
          rowLabel: String.fromCharCode(65 + r),
          seatNumber: String(c + 1),
          gridX: c,
          gridY: r,
          sectorName: r === 0 ? 'VIP' : 'Standard',
          isAccessible: r === 0 && c === 0,
          isAdminReserved: r === 0 && c === 3,
        });
      }
    }

    const mapRes = await request(app)
      .put(`/api/admin/halls/${createdHallId}/map`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        rowsCount: 3,
        colsCount: 4,
        mapImageUrl: 'https://example.com/sala-aurea.jpg',
        sectors: [
          { name: 'VIP', color: '#ca8a04', basePrice: 6000 },
          { name: 'Standard', color: '#be123c', basePrice: 3000 },
        ],
        seats,
      });
    expect(mapRes.status).toBe(200);
    expect(mapRes.body.capacity).toBe(12);
    expect(mapRes.body.mapImageUrl).toBe('https://example.com/sala-aurea.jpg');
  });

  it('TF-04: Admin crea Spettacolo e Replica con listino custom e catalogo filtra correttamente', async () => {
    const showRes = await request(app)
      .post('/api/admin/shows')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        titleIt: 'Tosca Test',
        titleEn: 'Tosca Test EN',
        descriptionIt: 'Opera lirica di prova',
        descriptionEn: 'Test opera',
        genre: 'Lirica',
        durationMinutes: 140,
      });
    expect(showRes.status).toBe(201);
    createdShowId = showRes.body.id;

    const hallDetail = await request(app).get(`/api/halls/${createdHallId}`);
    const vipSector = hallDetail.body.sectors.find((s: { name: string }) => s.name === 'VIP');

    const perfRes = await request(app)
      .post('/api/admin/performances')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        showId: createdShowId,
        hallId: createdHallId,
        startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        sectorPrices: [{ sectorId: vipSector.id, priceCents: 6500 }],
      });
    expect(perfRes.status).toBe(201);
    createdPerfId = perfRes.body.id;

    const catRes = await request(app).get('/api/shows?genre=Lirica&city=Torino');
    expect(catRes.status).toBe(200);
    expect(catRes.body.some((s: { id: string }) => s.id === createdShowId)).toBe(true);
  });

  it('TF-05: I posti riservati admin appaiono occupati (ADMIN_RESERVED) e non bloccabili', async () => {
    const seatsRes = await request(app).get(`/api/performances/${createdPerfId}/seats`);
    expect(seatsRes.status).toBe(200);

    const reservedSeat = seatsRes.body.seats.find(
      (s: { rowLabel: string; seatNumber: string }) =>
        s.rowLabel === 'A' && s.seatNumber === '4'
    );
    expect(reservedSeat.status).toBe('ADMIN_RESERVED');

    const lockAttempt = await request(app)
      .post(`/api/performances/${createdPerfId}/lock`)
      .send({ seatIds: [reservedSeat.id] });
    expect(lockAttempt.status).toBe(409);
  });

  it('TF-06 & TF-07: Lock temporaneo 15 min blocca per altro utente e si rilascia a scadenza', async () => {
    const seatsRes = await request(app).get(`/api/performances/${createdPerfId}/seats`);
    const seatA1 = seatsRes.body.seats.find(
      (s: { rowLabel: string; seatNumber: string }) =>
        s.rowLabel === 'A' && s.seatNumber === '1'
    );

    const lock1 = await request(app)
      .post(`/api/performances/${createdPerfId}/lock`)
      .send({ seatIds: [seatA1.id] });
    expect(lock1.status).toBe(200);
    const diffMin =
      (new Date(lock1.body.expiresAt).getTime() - Date.now()) / (1000 * 60);
    expect(diffMin).toBeGreaterThan(14);
    expect(diffMin).toBeLessThanOrEqual(15.1);

    // Altro utente bloccato
    const lock2 = await request(app)
      .post(`/api/performances/${createdPerfId}/lock`)
      .send({ seatIds: [seatA1.id] });
    expect(lock2.status).toBe(409);

    // Simula scadenza del lock nel DB
    const prisma = getPrisma();
    await prisma.seatLock.updateMany({
      where: { lockSessionId: lock1.body.lockSessionId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    // Ora un altro utente può bloccarlo
    const lock3 = await request(app)
      .post(`/api/performances/${createdPerfId}/lock`)
      .send({ seatIds: [seatA1.id] });
    expect(lock3.status).toBe(200);

    // Rilascia lock
    await request(app).delete(
      `/api/performances/${createdPerfId}/lock/${lock3.body.lockSessionId}`
    );
  });

  it('TF-08 & TF-09: Checkout Ospite con codice promo + Stripe + biglietti nominativi individuali', async () => {
    const seatsRes = await request(app).get(`/api/performances/${createdPerfId}/seats`);
    const seatA1 = seatsRes.body.seats.find(
      (s: { rowLabel: string; seatNumber: string }) =>
        s.rowLabel === 'A' && s.seatNumber === '1'
    );
    const seatA2 = seatsRes.body.seats.find(
      (s: { rowLabel: string; seatNumber: string }) =>
        s.rowLabel === 'A' && s.seatNumber === '2'
    );

    const lockRes = await request(app)
      .post(`/api/performances/${createdPerfId}/lock`)
      .send({ seatIds: [seatA1.id, seatA2.id] });
    expect(lockRes.status).toBe(200);

    const promoCheck = await request(app)
      .post('/api/bookings/validate-code')
      .send({
        performanceId: createdPerfId,
        seatIds: [seatA1.id, seatA2.id],
        code: 'TEATRO20',
      });
    expect(promoCheck.status).toBe(200);
    expect(promoCheck.body.discountCents).toBe(2600); // 20% di 13000

    const orderRes = await request(app)
      .post('/api/bookings')
      .send({
        performanceId: createdPerfId,
        lockSessionId: lockRes.body.lockSessionId,
        seatIds: [seatA1.id, seatA2.id],
        namingMode: 'INDIVIDUAL',
        paymentMethod: 'STRIPE',
        guestInfo: {
          email: 'ospite@example.com',
          firstName: 'Paolo',
          lastName: 'Ospite',
        },
        seatHolders: [
          { seatId: seatA1.id, firstName: 'Paolo', lastName: 'Ospite' },
          { seatId: seatA2.id, firstName: 'Sara', lastName: 'Amica' },
        ],
        promoCode: 'TEATRO20',
      });
    expect(orderRes.status).toBe(201);
    const order = orderRes.body.reservation;
    createdOrderStripe = order.orderCode;
    const guestToken = order.guestAccessToken;

    const confirmRes = await request(app)
      .post(`/api/bookings/${createdOrderStripe}/confirm-stripe`)
      .send({
        paymentIntentId: order.stripePaymentIntentId,
        guestToken,
      });
    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.status).toBe('CONFIRMED');
    expect(confirmRes.body.tickets).toHaveLength(2);
    expect(confirmRes.body.tickets[0].holderFirstName).not.toBe(
      confirmRes.body.tickets[1].holderFirstName
    );
    createdTicketCode = confirmRes.body.tickets[0].ticketCode;
  });

  it('TF-10: Spettatore acquista Abbonamento, usa Capogruppo unico + Voucher', async () => {
    const plansRes = await request(app).get('/api/subscriptions/plans');
    expect(plansRes.status).toBe(200);
    const planId = plansRes.body[0].id;

    const subRes = await request(app)
      .post('/api/subscriptions/purchase')
      .set('Authorization', `Bearer ${spectatorToken}`)
      .send({ planId });
    expect(subRes.status).toBe(201);
    expect(subRes.body.remainingEntries).toBe(5);

    const seatsRes = await request(app).get(`/api/performances/${createdPerfId}/seats`);
    const seatB1 = seatsRes.body.seats.find(
      (s: { rowLabel: string; seatNumber: string }) =>
        s.rowLabel === 'B' && s.seatNumber === '1'
    );
    const seatB2 = seatsRes.body.seats.find(
      (s: { rowLabel: string; seatNumber: string }) =>
        s.rowLabel === 'B' && s.seatNumber === '2'
    );

    const lockRes = await request(app)
      .post(`/api/performances/${createdPerfId}/lock`)
      .send({ seatIds: [seatB1.id, seatB2.id] });

    const orderRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${spectatorToken}`)
      .send({
        performanceId: createdPerfId,
        lockSessionId: lockRes.body.lockSessionId,
        seatIds: [seatB1.id, seatB2.id],
        namingMode: 'GROUP_LEADER',
        paymentMethod: 'STRIPE',
        groupLeaderName: { firstName: 'Luca', lastName: 'Capogruppo' },
        promoCode: subRes.body.code,
      });
    expect(orderRes.status).toBe(201);
    expect(orderRes.body.reservation.totalCents).toBe(0);
    expect(orderRes.body.reservation.status).toBe('CONFIRMED');
    expect(
      orderRes.body.reservation.tickets.every(
        (t: { holderLastName: string }) => t.holderLastName === 'Capogruppo'
      )
    ).toBe(true);

    const mySubs = await request(app)
      .get('/api/subscriptions/my')
      .set('Authorization', `Bearer ${spectatorToken}`);
    expect(mySubs.body[0].remainingEntries).toBe(3);
  });

  it('TF-11 & TF-12: Prenotazione Botteghino resta riservata, Operatore incassa e valida ingresso QR (anti-doppio check-in)', async () => {
    const seatsRes = await request(app).get(`/api/performances/${createdPerfId}/seats`);
    const seatC1 = seatsRes.body.seats.find(
      (s: { rowLabel: string; seatNumber: string }) =>
        s.rowLabel === 'C' && s.seatNumber === '1'
    );

    const lockRes = await request(app)
      .post(`/api/performances/${createdPerfId}/lock`)
      .send({ seatIds: [seatC1.id] });

    const orderRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${spectatorToken}`)
      .send({
        performanceId: createdPerfId,
        lockSessionId: lockRes.body.lockSessionId,
        seatIds: [seatC1.id],
        namingMode: 'GROUP_LEADER',
        paymentMethod: 'BOX_OFFICE',
        groupLeaderName: { firstName: 'Luca', lastName: 'Rossi' },
      });
    expect(orderRes.status).toBe(201);
    createdOrderBoxOffice = orderRes.body.reservation.orderCode;
    expect(orderRes.body.reservation.status).toBe('AWAITING_BOX_OFFICE');

    // Operatore cerca e conferma pagamento al botteghino
    const searchRes = await request(app)
      .get(`/api/operator/bookings?q=${createdOrderBoxOffice}`)
      .set('Authorization', `Bearer ${operatorToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body).toHaveLength(1);

    const payBoxRes = await request(app)
      .post(`/api/operator/bookings/${createdOrderBoxOffice}/confirm-payment`)
      .set('Authorization', `Bearer ${operatorToken}`);
    expect(payBoxRes.status).toBe(200);
    expect(payBoxRes.body.status).toBe('CONFIRMED');

    // Check-in biglietto Stripe valido
    const checkin1 = await request(app)
      .post(`/api/operator/tickets/${createdTicketCode}/checkin`)
      .set('Authorization', `Bearer ${operatorToken}`);
    expect(checkin1.status).toBe(200);
    expect(checkin1.body.ticket.isCheckedIn).toBe(true);

    // Secondo check-in bloccato
    const checkin2 = await request(app)
      .post(`/api/operator/tickets/${createdTicketCode}/checkin`)
      .set('Authorization', `Bearer ${operatorToken}`);
    expect(checkin2.status).toBe(409);
  });

  it('TF-13, TF-14 & TF-15: Rimborso entro 10 giorni sullo stesso canale (Stripe/Botteghino), rifiuto oltre 10 gg', async () => {
    // Rimborso entro 10 gg su ordine botteghino pagato da spettatore
    const refundBox = await request(app)
      .post(`/api/bookings/${createdOrderBoxOffice}/refund`)
      .set('Authorization', `Bearer ${spectatorToken}`)
      .send({});
    expect(refundBox.status).toBe(200);
    expect(refundBox.body.status).toBe('REFUNDED');
    expect(refundBox.body.refundChannel).toBe('BOX_OFFICE');

    // Simula un ordine acquistato 11 giorni fa -> deve essere rifiutato
    const prisma = getPrisma();
    const elevenDaysAgo = new Date(Date.now() - 11 * 24 * 60 * 60 * 1000);
    await prisma.reservation.update({
      where: { orderCode: createdOrderStripe },
      data: { purchasedAt: elevenDaysAgo },
    });

    const orderObj = await prisma.reservation.findUnique({
      where: { orderCode: createdOrderStripe },
    });

    const lateRefund = await request(app)
      .post(`/api/bookings/${createdOrderStripe}/refund`)
      .send({ guestToken: orderObj?.guestAccessToken });
    expect(lateRefund.status).toBe(400);
  });

  it('TF-16, TF-17 & TF-18: Notifiche/Email dev, Report Incassi Admin, Export CSV e gestione ruoli', async () => {
    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${spectatorToken}`);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.length).toBeGreaterThan(0);

    const emailsRes = await request(app)
      .get('/api/admin/dev-emails')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(emailsRes.status).toBe(200);
    expect(emailsRes.body.length).toBeGreaterThan(0);

    const reportRes = await request(app)
      .get('/api/admin/reports/revenue')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(reportRes.status).toBe(200);
    expect(reportRes.body.summary.totalRevenueCents).toBeGreaterThan(0);
    expect(reportRes.body.summary.refundedCents).toBeGreaterThan(0);

    const csvRes = await request(app)
      .get('/api/admin/reports/revenue/export')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain('OrderCode');

    const usersRes = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(usersRes.status).toBe(200);
    const specUser = usersRes.body.find(
      (u: { email: string }) => u.email === 'spettatore@palcoreale.it'
    );
    expect(specUser).toBeDefined();
    expect(specUser.passwordHash).toBeUndefined();
  });
});
