// src/routes/chat.ts
import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { validate } from '../middleware/validate';
import { checkTierLimit } from '../middleware/tierLimits';
import { prisma } from '../config/database';
import { chat, chatStream, solveDoubt } from '../services/ai.service';
import { getDocumentContext } from '../services/document.service';
import { AppError } from '../utils/errors';

const router = Router();

// GET /api/chat/sessions - List chat sessions
router.get('/sessions', async (req, res, next) => {
  try {
    const sessions = await prisma.chatSession.findMany({
      where: { userId: req.user!.id },
      orderBy: { updatedAt: 'desc' },
      take: 50,
      include: {
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
        _count: { select: { messages: true } },
      },
    });
    res.json(sessions);
  } catch (err) { next(err); }
});

// POST /api/chat/sessions - Create session
router.post('/sessions',
  [body('title').optional().isString(), body('documentIds').optional().isArray()],
  validate,
  async (req: any, res: any, next: any) => {
    try {
      const { title = 'New Chat', documentIds = [], mode = 'GENERAL' } = req.body;

      const session = await prisma.chatSession.create({
        data: {
          userId: req.user!.id,
          title,
          mode,
          contexts: documentIds.length ? {
            create: documentIds.map((id: string) => ({ documentId: id }))
          } : undefined,
        },
        include: { contexts: { include: { document: true } } },
      });

      res.status(201).json(session);
    } catch (err) { next(err); }
  }
);

// GET /api/chat/sessions/:id/messages
router.get('/sessions/:id/messages',
  async (req: any, res: any, next: any) => {
    try {
      const messages = await prisma.chatMessage.findMany({
        where: { sessionId: req.params.id },
        orderBy: { createdAt: 'asc' },
      });
      res.json(messages);
    } catch (err) { next(err); }
  }
);

// POST /api/chat/sessions/:id/messages - Send message (streaming)
router.post('/sessions/:id/messages',
  checkTierLimit('chat'),
  [
    body('content').isString().notEmpty(),
    body('explainMode').optional().isIn(['SIMPLE', 'DETAILED', 'EXAM_FOCUSED']),
  ],
  validate,
  async (req: any, res: any, next: any) => {
    try {
      const { content, explainMode = 'DETAILED' } = req.body;
      const sessionId = req.params.id;

      // Get session with context
      const session = await prisma.chatSession.findUnique({
        where: { id: sessionId, userId: req.user!.id },
        include: {
          messages: { orderBy: { createdAt: 'asc' }, take: 20 },
          contexts: true,
        },
      });
      if (!session) throw new AppError('Session not found', 404);

      // Save user message
      await prisma.chatMessage.create({
        data: { sessionId, role: 'USER', content },
      });

      // Get document context if any
      const documentIds = session.contexts.map(c => c.documentId);
      const context = documentIds.length
        ? await getDocumentContext(documentIds, content)
        : undefined;

      // Build message history
      const history = session.messages.map(m => ({
        role: m.role.toLowerCase() as 'user' | 'assistant',
        content: m.content,
      }));
      history.push({ role: 'user', content });

      // Stream response
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      let fullResponse = '';

      for await (const chunk of chatStream(history, { mode: explainMode, context })) {
        fullResponse += chunk;
        res.write(`data: ${JSON.stringify({ delta: chunk })}\n\n`);
      }

      // Save assistant message
      await prisma.chatMessage.create({
        data: { sessionId, role: 'ASSISTANT', content: fullResponse, explainMode },
      });

      // Update session title if first message
      if (session.messages.length === 0) {
        const title = content.slice(0, 50) + (content.length > 50 ? '...' : '');
        await prisma.chatSession.update({
          where: { id: sessionId },
          data: { title, updatedAt: new Date() },
        });
      } else {
        await prisma.chatSession.update({
          where: { id: sessionId },
          data: { updatedAt: new Date() },
        });
      }

      // Increment usage
      await prisma.user.update({
        where: { id: req.user!.id },
        data: { chatCount: { increment: 1 } },
      });

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err) { next(err); }
  }
);

// POST /api/chat/doubt - Solve a doubt
router.post('/doubt',
  checkTierLimit('chat'),
  [body('question').isString().notEmpty(), body('subject').optional().isString()],
  validate,
  async (req: any, res: any, next: any) => {
    try {
      const { question, subject } = req.body;
      const answer = await solveDoubt(question, subject);

      await prisma.user.update({
        where: { id: req.user!.id },
        data: { chatCount: { increment: 1 } },
      });

      res.json({ answer });
    } catch (err) { next(err); }
  }
);

// DELETE /api/chat/sessions/:id
router.delete('/sessions/:id', async (req: any, res, next) => {
  try {
    const session = await prisma.chatSession.findUnique({
      where: { id: req.params.id, userId: req.user!.id }
    });
    if (!session) throw new AppError('Session not found', 404);

    await prisma.chatSession.delete({
      where: { id: req.params.id }
    });

    res.json({ message: 'Session deleted' });
  } catch (err) { next(err); }
});

export default router;
