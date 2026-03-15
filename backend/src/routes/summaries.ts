import { Router } from 'express';
import { prisma } from '../config/database';
import { summarizeDocument } from '../services/ai.service';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.post('/', async (req: any, res, next) => {
  try {
    const { documentId } = req.body;
    const document = await prisma.document.findUnique({ where: { id: documentId, userId: req.user!.id } });
    if (!document) throw new AppError('Document not found', 404);
    const text = document.processedText || document.rawText || '';
    if (!text) throw new AppError('Document not processed yet', 400);
    const result = await summarizeDocument(text, document.title);
    const summary = await prisma.summary.create({
      data: { documentId, userId: req.user!.id, shortSummary: result.shortSummary, bulletPoints: result.bulletPoints, keyConcepts: result.keyConcepts, examSheet: result.examSheet }
    });
    res.status(201).json(summary);
  } catch (err) { next(err); }
});

router.get('/:documentId', async (req: any, res, next) => {
  try {
    const summary = await prisma.summary.findFirst({ where: { documentId: req.params.documentId, userId: req.user!.id }, orderBy: { createdAt: 'desc' } });
    if (!summary) throw new AppError('Summary not found', 404);
    res.json(summary);
  } catch (err) { next(err); }
});

export default router;