import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret =
  process.env.JWT_SECRET ||
  (nodeEnv === 'production'
    ? (() => {
        throw new Error('JWT_SECRET must be set in production');
      })()
    : 'dev-super-secret-change-in-production-min-32-chars');

export const env = {
  nodeEnv,
  port: Number(process.env.PORT || 4000),
  useLocalPglite:
    process.env.USE_LOCAL_PGLITE === 'true' || !process.env.DATABASE_URL,
  pgliteDataDir: process.env.PGLITE_DATA_DIR || './data/pglite',
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  enableMockAuth: process.env.ENABLE_MOCK_AUTH !== 'false',
};
