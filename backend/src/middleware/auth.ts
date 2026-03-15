import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import * as admin from 'firebase-admin';

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    } as admin.ServiceAccount),
  });
}

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; email: string; tier: string };
    }
  }
}

export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;
  constructor(message: string, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

const tokenCache = new Map<string, { userId: string; email: string; expires: number }>();

export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.headers.authorization?.split('Bearer ')[1];
    if (!token) return next(new AppError('No token provided', 401));

    // Check memory cache first (fastest)
    const cacheKey = token.slice(-30);
    const cached = tokenCache.get(cacheKey);
    if (cached && cached.expires > Date.now()) {
      req.user = { id: cached.userId, email: cached.email, tier: 'FREE' };
      return next();
    }

    // Verify with Firebase
    const decoded = await admin.auth().verifyIdToken(token);
    const uid = decoded.uid;
    const email = decoded.email || '';

    let user = await prisma.user.findFirst({
      where: { OR: [{ firebaseUid: uid }, { email }] },
      select: { id: true, email: true, tier: true },
    });

    if (!user) {
      user = await prisma.user.create({
        data: { firebaseUid: uid, email },
        select: { id: true, email: true, tier: true },
      });
    }

    // Cache for 10 minutes
    tokenCache.set(cacheKey, { userId: user.id, email: user.email, expires: Date.now() + 600000 });

    req.user = { id: user.id, email: user.email, tier: user.tier };
    next();
  } catch (err) {
    next(new AppError('Invalid or expired token', 401));
  }
}

export function checkTierLimit(type: 'chat' | 'upload') {
  return async (req: any, res: any, next: any) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: { tier: true, chatCount: true, uploadCount: true, lastResetAt: true }
      });
      if (!user) return next(new AppError('User not found', 404));
      if (user.tier === 'PREMIUM' || user.tier === 'ENTERPRISE') return next();
      const hoursSinceReset = (Date.now() - user.lastResetAt.getTime()) / 3600000;
      if (hoursSinceReset >= 24) {
        await prisma.user.update({
          where: { id: req.user!.id },
          data: { chatCount: 0, uploadCount: 0, lastResetAt: new Date() }
        });
        return next();
      }
      const limits = { chat: Number(process.env.FREE_TIER_CHAT_LIMIT || 20), upload: Number(process.env.FREE_TIER_UPLOAD_LIMIT || 5) };
      const counts = { chat: user.chatCount, upload: user.uploadCount };
      if (counts[type] >= limits[type]) {
        return next(new AppError('Free tier limit reached. Upgrade to Premium.', 429));
      }
      next();
    } catch (err) { next(err); }
  };
}