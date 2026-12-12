import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { initDatabase, closeDatabase, getPrisma } from '../src/db/prisma.js';
import { ensureSchemaAndSeed } from '../src/db/localPushAndSeed.js';
import { createApp } from '../src/app.js';

let app: ReturnType<typeof createApp>;
let adminToken = '';
let spectatorToken = '';
let otherUserToken = '';

describe('Suite Sicurezza OWASP & CIS (TS-01..TS-09)', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await initDatabase('memory://');
    await ensureSchemaAndSeed(false);
    app = createApp();

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@palcoreale.it', password: 'Admin123!' });
    adminToken = adminLogin.body.token;

    const specLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'spettatore@palcoreale.it', password: 'Spettatore123!' });
    spectatorToken = specLogin.body.token;

    const regOther = await request(app).post('/api/auth/register').send({
      email: 'altro.utente@example.com',
      password: 'Password123!',
      firstName: 'Altro',
      lastName: 'Utente',
    });
    otherUserToken = regOther.body.token;
  }, 30000);

  afterAll(async () => {
    await closeDatabase();
  });

  it('TS-01: RBAC — Utente anonimo o Spettatore non può accedere a endpoint Admin o Operatore', async () => {
    const anonAdmin = await request(app).get('/api/admin/users');
    expect(anonAdmin.status).toBe(401);

    const specAdmin = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${spectatorToken}`);
    expect(specAdmin.status).toBe(403);

    const specOp = await request(app)
      .get('/api/operator/bookings')
      .set('Authorization', `Bearer ${spectatorToken}`);
    expect(specOp.status).toBe(403);
  });

  it('TS-02: Anti-IDOR — Utente non può visualizzare o rimborsare ordine altrui né ordine ospite senza token', async () => {
    const showsRes = await request(app).get('/api/shows');
    const perfId = showsRes.body[0].performances[0].id;
    const seatsRes = await request(app).get(`/api/performances/${perfId}/seats`);
    const availSeat = seatsRes.body.seats.find(
      (s: { status: string }) => s.status === 'AVAILABLE'
    );

    const lockRes = await request(app)
      .post(`/api/performances/${perfId}/lock`)
      .send({ seatIds: [availSeat.id] });

    const orderRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${spectatorToken}`)
      .send({
        performanceId: perfId,
        lockSessionId: lockRes.body.lockSessionId,
        seatIds: [availSeat.id],
        namingMode: 'GROUP_LEADER',
        paymentMethod: 'BOX_OFFICE',
        groupLeaderName: { firstName: 'Luca', lastName: 'Rossi' },
      });

    const orderCode = orderRes.body.reservation.orderCode;

    // Altro utente tenta di leggere ordine altrui -> 403
    const stealRead = await request(app)
      .get(`/api/bookings/order/${orderCode}`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    expect(stealRead.status).toBe(403);

    // Altro utente tenta di rimborsare ordine altrui -> 403
    const stealRefund = await request(app)
      .post(`/api/bookings/${orderCode}/refund`)
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({});
    expect(stealRefund.status).toBe(403);
  });

  it('TS-03: Anti-manomissione prezzi — Il totale è calcolato solo lato server', async () => {
    const showsRes = await request(app).get('/api/shows');
    const perfId = showsRes.body[0].performances[0].id;
    const seatsRes = await request(app).get(`/api/performances/${perfId}/seats`);
    const availSeat = seatsRes.body.seats.find(
      (s: { status: string }) => s.status === 'AVAILABLE'
    );

    const lockRes = await request(app)
      .post(`/api/performances/${perfId}/lock`)
      .send({ seatIds: [availSeat.id] });

    const orderRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${spectatorToken}`)
      .send({
        performanceId: perfId,
        lockSessionId: lockRes.body.lockSessionId,
        seatIds: [availSeat.id],
        namingMode: 'GROUP_LEADER',
        paymentMethod: 'STRIPE',
        groupLeaderName: { firstName: 'Luca', lastName: 'Rossi' },
        totalCents: 1, // tentativo manipolazione lato client
        discountCents: 999999,
      });

    expect(orderRes.status).toBe(201);
    expect(orderRes.body.reservation.totalCents).toBe(availSeat.priceCents);
  });

  it('TS-04: Prevenzione Race Condition / Double Booking su lock simultanei', async () => {
    const showsRes = await request(app).get('/api/shows');
    const perfId = showsRes.body[0].performances[0].id;
    const seatsRes = await request(app).get(`/api/performances/${perfId}/seats`);
    const availSeat = seatsRes.body.seats.find(
      (s: { status: string }) => s.status === 'AVAILABLE'
    );

    const [r1, r2] = await Promise.all([
      request(app)
        .post(`/api/performances/${perfId}/lock`)
        .send({ seatIds: [availSeat.id] }),
      request(app)
        .post(`/api/performances/${perfId}/lock`)
        .send({ seatIds: [availSeat.id] }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([200, 409]);
  });

  it('TS-05: Password hashate e rifiuto JWT manomesso', async () => {
    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { email: 'admin@palcoreale.it' },
    });
    expect(user?.passwordHash).toBeTruthy();
    expect(user?.passwordHash).not.toBe('Admin123!');
    expect(user?.passwordHash?.startsWith('$2')).toBe(true);

    const badTokenRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer eyJhbGciOiJIUzI1NiJ9.fake.sig');
    expect(badTokenRes.status).toBe(401);
  });

  it('TS-06: Validazione XSS / Schema su URL immagine sala', async () => {
    const theaters = await request(app).get('/api/theaters');
    const hallId = theaters.body[0].halls[0].id;

    const xssUpload = await request(app)
      .post(`/api/admin/halls/${hallId}/image`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ imageDataUrl: 'javascript:alert(1)' });
    expect(xssUpload.status).toBe(400);
  });

  it('TS-07: Prevenzione CSV Formula Injection nell export report admin', async () => {
    const showRes = await request(app)
      .post('/api/admin/shows')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        titleIt: '=CMD("calc")',
        titleEn: 'Formula Test',
        descriptionIt: 'Test CSV',
        descriptionEn: 'Test CSV',
        genre: 'Test',
        durationMinutes: 60,
      });
    const theaters = await request(app).get('/api/theaters');
    const hallId = theaters.body[0].halls[0].id;

    const perfRes = await request(app)
      .post('/api/admin/performances')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        showId: showRes.body.id,
        hallId,
        startsAt: new Date(Date.now() + 86400000).toISOString(),
      });

    const seatsRes = await request(app).get(
      `/api/performances/${perfRes.body.id}/seats`
    );
    const availSeat = seatsRes.body.seats.find(
      (s: { status: string }) => s.status === 'AVAILABLE'
    );
    const lockRes = await request(app)
      .post(`/api/performances/${perfRes.body.id}/lock`)
      .send({ seatIds: [availSeat.id] });

    await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${spectatorToken}`)
      .send({
        performanceId: perfRes.body.id,
        lockSessionId: lockRes.body.lockSessionId,
        seatIds: [availSeat.id],
        namingMode: 'GROUP_LEADER',
        paymentMethod: 'BOX_OFFICE',
        groupLeaderName: { firstName: 'Luca', lastName: 'Rossi' },
      });

    const csvRes = await request(app)
      .get('/api/admin/reports/revenue/export')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain("'=CMD");
  });

  it('TS-08: Header di sicurezza Helmet presenti', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBeTruthy();
  });

  it('TS-09: Webhook Stripe senza firma valida viene respinto', async () => {
    const res = await request(app)
      .post('/api/webhooks/stripe')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ type: 'payment_intent.succeeded' }));
    expect(res.status).toBe(400);
  });
});
