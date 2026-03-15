import { Router } from 'express';
import { semanticSearch } from '../services/ai.service';

const router = Router();

router.post('/semantic', async (req: any, res, next) => {
  try {
    const { query, documentIds } = req.body;
    const results = await semanticSearch(query, req.user!.id, documentIds, 5);
    res.json(results);
  } catch (err) { next(err); }
});

export default router;