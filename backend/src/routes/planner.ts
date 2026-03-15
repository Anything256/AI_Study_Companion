import { Router } from 'express';
import { prisma } from '../config/database';
import { generateStudyPlan } from '../services/ai.service';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.get('/', async (req: any, res, next) => {
  try {
    const plans = await prisma.studyPlan.findMany({ where: { userId: req.user!.id }, include: { subjects: true, _count: { select: { sessions: true } } }, orderBy: { createdAt: 'desc' } });
    res.json(plans);
  } catch (err) { next(err); }
});

router.get('/:id', async (req: any, res, next) => {
  try {
    const plan = await prisma.studyPlan.findUnique({ where: { id: req.params.id }, include: { subjects: true, sessions: { orderBy: { date: 'asc' } } } });
    if (!plan) throw new AppError('Plan not found', 404);
    res.json(plan);
  } catch (err) { next(err); }
});

router.post('/generate', async (req: any, res, next) => {
  try {
    const { title, subjects, startDate, endDate, hoursPerDay } = req.body;
    const sessions = await generateStudyPlan({ subjects, startDate, endDate, hoursPerDay });
    const plan = await prisma.studyPlan.create({ data: { userId: req.user!.id, title, startDate: new Date(startDate), endDate: new Date(endDate), subjects: { create: subjects.map((s: any) => ({ name: s.name, chapters: s.chapters, examDate: new Date(s.examDate), hoursPerDay: s.hoursPerDay || hoursPerDay, priority: s.priority || 1, color: s.color || '#6366f1' })) }, sessions: { create: sessions.map((s: any) => ({ subject: s.subject, chapter: s.chapter, date: new Date(s.date), duration: s.duration, notes: s.reason })) } }, include: { subjects: true, sessions: { orderBy: { date: 'asc' } } } });
    res.status(201).json(plan);
  } catch (err) { next(err); }
});

router.patch('/sessions/:id/complete', async (req: any, res, next) => {
  try {
    const session = await prisma.studySession.update({ where: { id: req.params.id }, data: { completed: true } });
    res.json(session);
  } catch (err) { next(err); }
});

export default router;