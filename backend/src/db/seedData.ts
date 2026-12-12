import bcrypt from 'bcryptjs';
import { getPrisma } from './prisma.js';

export async function seedDatabaseIfEmpty() {
  const prisma = getPrisma();
  const userCount = await prisma.user.count();
  if (userCount > 0) return;

  const adminPass = await bcrypt.hash('Admin123!', 10);
  const opPass = await bcrypt.hash('Operator123!', 10);
  const userPass = await bcrypt.hash('Spettatore123!', 10);

  await prisma.user.createMany({
    data: [
      {
        email: 'admin@palcoreale.it',
        passwordHash: adminPass,
        firstName: 'Elena',
        lastName: 'Direttrice',
        role: 'ADMIN',
        authProvider: 'LOCAL',
      },
      {
        email: 'operatore@palcoreale.it',
        passwordHash: opPass,
        firstName: 'Marco',
        lastName: 'Biglietteria',
        role: 'OPERATOR',
        authProvider: 'LOCAL',
      },
      {
        email: 'spettatore@palcoreale.it',
        passwordHash: userPass,
        firstName: 'Luca',
        lastName: 'Rossi',
        role: 'SPECTATOR',
        authProvider: 'LOCAL',
      },
    ],
  });

  // Teatro 1 con 2 Sale
  const teatroVerdi = await prisma.theater.create({
    data: {
      name: 'Teatro Verdi',
      city: 'Milano',
      address: 'Via Lirica 12',
      description: 'Storico teatro cittadino con acustica ottocentesca.',
      phone: '+39 02 1234567',
      email: 'info@teatroverdi.it',
    },
  });

  const salaGrande = await prisma.hall.create({
    data: {
      theaterId: teatroVerdi.id,
      name: 'Sala Grande',
      rowsCount: 6,
      colsCount: 8,
      capacity: 48,
      accessibilityNotes: 'Accesso privo di barriere in Platea fila A.',
      mapImageUrl:
        'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=900&q=80',
    },
  });

  const secGold = await prisma.sector.create({
    data: { hallId: salaGrande.id, name: 'Platea Gold', color: '#ca8a04', basePrice: 4500 },
  });
  const secPlatea = await prisma.sector.create({
    data: { hallId: salaGrande.id, name: 'Platea', color: '#be123c', basePrice: 3200 },
  });
  const secGalleria = await prisma.sector.create({
    data: { hallId: salaGrande.id, name: 'Galleria', color: '#0284c7', basePrice: 2000 },
  });

  const seatsData = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 8; c++) {
      const sectorId = r < 2 ? secGold.id : r < 4 ? secPlatea.id : secGalleria.id;
      seatsData.push({
        hallId: salaGrande.id,
        sectorId,
        rowLabel: String.fromCharCode(65 + r),
        seatNumber: String(c + 1),
        gridX: c,
        gridY: r,
        isAccessible: r === 0 && (c === 0 || c === 7),
        isAdminReserved: r === 1 && (c === 3 || c === 4),
      });
    }
  }
  await prisma.seat.createMany({ data: seatsData });

  const salaRidotto = await prisma.hall.create({
    data: {
      theaterId: teatroVerdi.id,
      name: 'Ridotto dei Palchi',
      rowsCount: 4,
      colsCount: 6,
      capacity: 24,
      accessibilityNotes: 'Ascensore diretto al piano.',
    },
  });

  const secRidotto = await prisma.sector.create({
    data: { hallId: salaRidotto.id, name: 'Poltrone', color: '#be123c', basePrice: 2800 },
  });
  const ridottoSeats = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 6; c++) {
      ridottoSeats.push({
        hallId: salaRidotto.id,
        sectorId: secRidotto.id,
        rowLabel: String.fromCharCode(65 + r),
        seatNumber: String(c + 1),
        gridX: c,
        gridY: r,
        isAccessible: r === 0 && c === 0,
        isAdminReserved: false,
      });
    }
  }
  await prisma.seat.createMany({ data: ridottoSeats });

  // Teatro 2
  const teatroOlimpico = await prisma.theater.create({
    data: {
      name: 'Teatro Olimpico Moderno',
      city: 'Roma',
      address: 'Corso Rinascimento 44',
      description: 'Palcoscenico contemporaneo per prosa, danza e concerti.',
    },
  });

  const salaRoma = await prisma.hall.create({
    data: {
      theaterId: teatroOlimpico.id,
      name: 'Sala Centrale',
      rowsCount: 5,
      colsCount: 8,
      capacity: 40,
      accessibilityNotes: 'Posti riservati in prima fila con ingresso dedicato.',
    },
  });
  const secRoma = await prisma.sector.create({
    data: { hallId: salaRoma.id, name: 'Platea Unica', color: '#7c3aed', basePrice: 3500 },
  });
  const romaSeats = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 8; c++) {
      romaSeats.push({
        hallId: salaRoma.id,
        sectorId: secRoma.id,
        rowLabel: String.fromCharCode(65 + r),
        seatNumber: String(c + 1),
        gridX: c,
        gridY: r,
        isAccessible: r === 0 && c === 0,
        isAdminReserved: false,
      });
    }
  }
  await prisma.seat.createMany({ data: romaSeats });

  // Spettacoli e Repliche
  const show1 = await prisma.show.create({
    data: {
      titleIt: 'La Traviata — Edizione di Gala',
      titleEn: 'La Traviata — Gala Edition',
      descriptionIt:
        'Il capolavoro di Giuseppe Verdi in una messa in scena sontuosa tra velluti, luci dorate e grande orchestra dal vivo.',
      descriptionEn:
        'Giuseppe Verdi’s masterpiece staged in lavish velvet, golden lighting and full live orchestra.',
      genre: 'Opera',
      durationMinutes: 150,
      director: 'Valeria Bellini',
      castInfo: 'S. Fontana, M. Conti, Orchestra Filarmonica',
      posterUrl:
        'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=900&q=80',
    },
  });

  const show2 = await prisma.show.create({
    data: {
      titleIt: 'Amleto nel XXI Secolo',
      titleEn: 'Hamlet in the 21st Century',
      descriptionIt:
        'Una rilettura intensa e contemporanea del dramma shakespeariano sul potere, il dubbio e la verità.',
      descriptionEn:
        'An intense contemporary staging of Shakespeare’s tragedy on power, doubt and truth.',
      genre: 'Prosa',
      durationMinutes: 125,
      director: 'Matteo Rinaldi',
      castInfo: 'L. Ferri, G. Moretti',
      posterUrl:
        'https://images.unsplash.com/photo-1514306191717-452ec28c7814?auto=format&fit=crop&w=900&q=80',
    },
  });

  const inFiveDays = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const inTwelveDays = new Date(Date.now() + 12 * 24 * 60 * 60 * 1000);

  await prisma.performance.create({
    data: {
      showId: show1.id,
      hallId: salaGrande.id,
      startsAt: inFiveDays,
      sectorPrices: {
        create: [
          { sectorId: secGold.id, priceCents: 5000 },
          { sectorId: secPlatea.id, priceCents: 3500 },
          { sectorId: secGalleria.id, priceCents: 2200 },
        ],
      },
    },
  });

  await prisma.performance.create({
    data: {
      showId: show2.id,
      hallId: salaRoma.id,
      startsAt: inTwelveDays,
      sectorPrices: {
        create: [{ sectorId: secRoma.id, priceCents: 3500 }],
      },
    },
  });

  await prisma.promoCode.create({
    data: {
      code: 'TEATRO20',
      discountType: 'PERCENTAGE',
      discountValue: 20,
      maxUses: 500,
    },
  });

  await prisma.voucher.create({
    data: {
      code: 'GIFT50',
      initialAmountCents: 5000,
      remainingAmountCents: 5000,
    },
  });

  await prisma.subscriptionPlan.create({
    data: {
      name: 'Carnet 5 Spettacoli',
      description: '5 ingressi validi su tutta la stagione in qualsiasi teatro',
      totalEntries: 5,
      priceCents: 11000,
    },
  });
}
