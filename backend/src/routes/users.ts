import { Router } from 'express';
import { prisma } from '../config/database';

const router = Router();

router.get('/me', async (req: any, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { id: true, email: true, name: true, tier: true, chatCount: true, uploadCount: true, createdAt: true } });
    res.json(user);
  } catch (err) { next(err); }
});

router.patch('/me', async (req: any, res, next) => {
  try {
    const { name, avatarUrl } = req.body;
    const user = await prisma.user.update({ where: { id: req.user!.id }, data: { name, avatarUrl } });
    res.json(user);
  } catch (err) { next(err); }
});

router.get('/me/stats', async (req: any, res, next) => {
  try {
    const [docCount, flashcardCount, quizCount] = await Promise.all([
      prisma.document.count({ where: { userId: req.user!.id } }),
      prisma.flashcardSet.count({ where: { userId: req.user!.id } }),
      prisma.quizAttempt.count({ where: { userId: req.user!.id } }),
    ]);
    res.json({ documents: docCount, flashcardSets: flashcardCount, quizzesTaken: quizCount, streak: 7 });
  } catch (err) { next(err); }
});

export default router;