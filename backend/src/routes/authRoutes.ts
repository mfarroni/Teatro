import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { getPrisma } from '../db/prisma.js';
import { env } from '../config/env.js';
import { requireAuth, signJwt } from '../middlewares/auth.js';
import { AppError } from '../middlewares/errorHandler.js';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const googleMockSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
});

function sanitizeUser(u: {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'SPECTATOR' | 'OPERATOR' | 'ADMIN';
  authProvider: 'LOCAL' | 'GOOGLE';
  createdAt: Date;
}) {
  return {
    id: u.id,
    email: u.email,
    firstName: u.firstName,
    lastName: u.lastName,
    role: u.role,
    authProvider: u.authProvider,
    createdAt: u.createdAt,
  };
}

router.post('/register', async (req, res, next) => {
  try {
    const body = registerSchema.parse(req.body);
    const prisma = getPrisma();
    const email = body.email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new AppError('Email già registrata', 409);
    }

    const passwordHash = await bcrypt.hash(body.password, 10);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName: body.firstName.trim(),
        lastName: body.lastName.trim(),
        role: 'SPECTATOR',
        authProvider: 'LOCAL',
      },
    });

    const token = signJwt({ userId: user.id, email: user.email, role: user.role });
    res.status(201).json({ user: sanitizeUser(user), token });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);
    const prisma = getPrisma();
    const email = body.email.toLowerCase().trim();

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash) {
      throw new AppError('Credenziali non valide', 401);
    }

    const match = await bcrypt.compare(body.password, user.passwordHash);
    if (!match) {
      throw new AppError('Credenziali non valide', 401);
    }

    const token = signJwt({ userId: user.id, email: user.email, role: user.role });
    res.json({ user: sanitizeUser(user), token });
  } catch (err) {
    next(err);
  }
});

router.post('/oauth/google', async (req, res, next) => {
  try {
    if (!env.enableMockAuth) {
      throw new AppError('OAuth mock disabilitato in questo ambiente', 403);
    }
    const body = googleMockSchema.parse(req.body);
    const prisma = getPrisma();
    const email = body.email.toLowerCase().trim();

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          firstName: body.firstName.trim(),
          lastName: body.lastName.trim(),
          role: 'SPECTATOR',
          authProvider: 'GOOGLE',
        },
      });
    }

    const token = signJwt({ userId: user.id, email: user.email, role: user.role });
    res.json({ user: sanitizeUser(user), token });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { id: req.authUser!.userId },
    });
    if (!user) throw new AppError('Utente non trovato', 404);
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

export default router;
