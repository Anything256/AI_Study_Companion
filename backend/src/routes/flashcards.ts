import { Router } from 'express';
import { prisma } from '../config/database';
import { generateFlashcards } from '../services/ai.service';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.get('/', async (req: any, res, next) => {
  try {
    const sets = await prisma.flashcardSet.findMany({ where: { userId: req.user!.id }, include: { _count: { select: { cards: true } } }, orderBy: { createdAt: 'desc' } });
    res.json(sets);
  } catch (err) { next(err); }
});

router.post('/generate', async (req: any, res, next) => {
  try {
    const { documentId, count = 15 } = req.body;
    const document = await prisma.document.findUnique({ where: { id: documentId, userId: req.user!.id } });
    if (!document) throw new AppError('Document not found', 404);
    const text = document.processedText || document.rawText || '';
    if (!text) throw new AppError('Document not processed yet', 400);
    const cards = await generateFlashcards(text, count, document.subject || undefined);
    const set = await prisma.flashcardSet.create({ data: { userId: req.user!.id, documentId, title: `${document.title} - Flashcards`, cards: { create: cards.map(c => ({ front: c.front, back: c.back })) } }, include: { cards: true } });
    res.status(201).json(set);
  } catch (err) { next(err); }
});

router.get('/:setId', async (req: any, res, next) => {
  try {
    const set = await prisma.flashcardSet.findUnique({ where: { id: req.params.setId }, include: { cards: true } });
    if (!set) throw new AppError('Set not found', 404);
    res.json(set);
  } catch (err) { next(err); }
});

router.get('/:setId/cards', async (req: any, res, next) => {
  try {
    const { mode } = req.query;
    const where: any = { setId: req.params.setId };
    if (mode === 'due') where.nextReviewAt = { lte: new Date() };
    const cards = await prisma.flashcard.findMany({ where, orderBy: mode === 'due' ? { nextReviewAt: 'asc' } : { createdAt: 'asc' } });
    res.json(cards);
  } catch (err) { next(err); }
});

router.post('/:setId/cards/:cardId/review', async (req: any, res, next) => {
  try {
    const { quality } = req.body;
    const card = await prisma.flashcard.findUnique({ where: { id: req.params.cardId } });
    if (!card) throw new AppError('Card not found', 404);
    let { easeFactor, interval, repetitions } = card;
    if (quality >= 3) { if (repetitions === 0) interval = 1; else if (repetitions === 1) interval = 6; else interval = Math.round(interval * easeFactor); repetitions++; }
    else { repetitions = 0; interval = 1; }
    easeFactor = Math.max(1.3, easeFactor + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
    const nextReviewAt = new Date();
    nextReviewAt.setDate(nextReviewAt.getDate() + interval);
    const updated = await prisma.flashcard.update({ where: { id: card.id }, data: { easeFactor, interval, repetitions, nextReviewAt, correctCount: quality >= 3 ? { increment: 1 } : card.correctCount, incorrectCount: quality < 3 ? { increment: 1 } : card.incorrectCount } });
    res.json(updated);
  } catch (err) { next(err); }
});

export default router;