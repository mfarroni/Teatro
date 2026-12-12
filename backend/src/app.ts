import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import theaterRoutes from './routes/theaterRoutes.js';
import showRoutes from './routes/showRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import operatorRoutes from './routes/operatorRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import { errorHandler } from './middlewares/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.nodeEnv === 'production' ? env.frontendUrl : true,
      credentials: true,
    })
  );

  // Raw body per webhook Stripe prima del JSON parser globale
  app.use(
    '/api/webhooks/stripe',
    express.raw({ type: 'application/json' })
  );

  app.use(express.json({ limit: '4mb' }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.nodeEnv === 'test' ? 1000 : 50,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', simulatedDb: env.useLocalPglite });
  });

  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api', theaterRoutes);
  app.use('/api', showRoutes);
  app.use('/api', bookingRoutes);
  app.use('/api/operator', operatorRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/notifications', notificationRoutes);

  app.use(errorHandler);
  return app;
}
