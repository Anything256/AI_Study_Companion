import { Router } from 'express';
import { prisma } from '../config/database';
import { generateQuiz } from '../services/ai.service';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.get('/', async (req: any, res, next) => {
  try {
    const quizzes = await prisma.quiz.findMany({ where: { userId: req.user!.id }, include: { _count: { select: { questions: true, attempts: true } }, attempts: { orderBy: { completedAt: 'desc' }, take: 1 } }, orderBy: { createdAt: 'desc' } });
    res.json(quizzes);
  } catch (err) { next(err); }
});

router.post('/generate', async (req: any, res, next) => {
  try {
    const { documentId, count = 10, types, difficulty = 'MEDIUM' } = req.body;
    const document = await prisma.document.findUnique({ where: { id: documentId, userId: req.user!.id } });
    if (!document) throw new AppError('Document not found', 404);
    const text = document.processedText || document.rawText || '';
    if (!text) throw new AppError('Document not processed yet', 400);
    const questions = await generateQuiz(text, { count, types, difficulty, subject: document.subject || undefined });
    const quiz = await prisma.quiz.create({ data: { userId: req.user!.id, documentId, title: `${document.title} - Quiz`, difficulty, questions: { create: questions.map((q, i) => ({ type: q.type, question: q.question, options: q.options || null, correctAnswer: q.correctAnswer, explanation: q.explanation, points: q.points, orderIndex: i })) } }, include: { questions: true } });
    res.status(201).json(quiz);
  } catch (err) { next(err); }
});

router.get('/:quizId', async (req: any, res, next) => {
  try {
    const quiz = await prisma.quiz.findUnique({ where: { id: req.params.quizId }, include: { questions: { orderBy: { orderIndex: 'asc' } } } });
    if (!quiz) throw new AppError('Quiz not found', 404);
    res.json(quiz);
  } catch (err) { next(err); }
});

router.post('/:quizId/submit', async (req: any, res, next) => {
  try {
    const { answers, timeTaken } = req.body;
    const quiz = await prisma.quiz.findUnique({ where: { id: req.params.quizId }, include: { questions: true } });
    if (!quiz) throw new AppError('Quiz not found', 404);
    let score = 0;
    const maxScore = quiz.questions.reduce((sum, q) => sum + q.points, 0);
    const graded = answers.map((a: any) => { const q = quiz.questions.find(q => q.id === a.questionId); const isCorrect = q?.correctAnswer.toLowerCase() === a.answer.toLowerCase(); if (isCorrect && q) score += q.points; return { ...a, isCorrect, correctAnswer: q?.correctAnswer, explanation: q?.explanation }; });
    const attempt = await prisma.quizAttempt.create({ data: { quizId: quiz.id, userId: req.user!.id, score, maxScore, percentage: maxScore > 0 ? (score / maxScore) * 100 : 0, timeTaken, answers: graded } });
    res.json({ attempt, graded, score, maxScore, percentage: attempt.percentage });
  } catch (err) { next(err); }
});

export default router;