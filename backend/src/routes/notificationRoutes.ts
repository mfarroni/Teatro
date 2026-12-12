import { Router } from 'express';
import { getPrisma } from '../db/prisma.js';
import { requireAuth } from '../middlewares/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const prisma = getPrisma();
    const items = await prisma.notification.findMany({
      where: { userId: req.authUser!.userId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/read', async (req, res, next) => {
  try {
    const prisma = getPrisma();
    await prisma.notification.updateMany({
      where: { id: req.params.id, userId: req.authUser!.userId },
      data: { isRead: true },
    });
    const updated = await prisma.notification.findUnique({
      where: { id: req.params.id },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

export default router;
