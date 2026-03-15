import { prisma } from '../config/database';
import { AppError } from './auth';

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

      const limits = {
        chat: Number(process.env.FREE_TIER_CHAT_LIMIT || 20),
        upload: Number(process.env.FREE_TIER_UPLOAD_LIMIT || 5)
      };
      const counts = { chat: user.chatCount, upload: user.uploadCount };

      if (counts[type] >= limits[type]) {
        return next(new AppError('Free tier limit reached. Upgrade to Premium.', 429));
      }
      next();
    } catch (err) { next(err); }
  };
}