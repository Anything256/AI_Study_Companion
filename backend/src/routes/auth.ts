import { Router } from 'express';
const router = Router();
router.get('/me', (req: any, res) => {
  res.json({ message: 'Auth working' });
});
export default router;