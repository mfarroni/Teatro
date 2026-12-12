import { getPrisma } from '../db/prisma.js';

export const notificationProvider = {
  async notifyUserAndEmail(params: {
    userId?: string | null;
    email?: string | null;
    title: string;
    message: string;
    type: string;
  }): Promise<void> {
    const prisma = getPrisma();

    if (params.userId) {
      await prisma.notification.create({
        data: {
          userId: params.userId,
          title: params.title,
          message: params.message,
          type: params.type,
        },
      });
    }

    if (params.email) {
      await prisma.devEmailLog.create({
        data: {
          to: params.email,
          subject: params.title,
          body: params.message,
        },
      });
    }
  },
};
