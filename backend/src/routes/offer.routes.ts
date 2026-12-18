import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';

import type { Db } from '../lib/prisma.js';
import { tradingSummary } from '../services/tradingSummary.js';
import { currentUser } from '../utils/currentUser.js';
import type { OfferController } from '../controllers/OfferController.js';
import type { AuthMiddleware } from '../middlewares/AuthMiddleware.js';

export function createOfferRoutes(auth: Pick<AuthMiddleware, 'requireAuth'>, controller: OfferController, db: Db): Router {
  const router = Router();
  const counterLimit = rateLimit({
    windowMs: 60_000, limit: 20, keyGenerator: (req) => currentUser(req).id,
    message: { success: false, error: 'Muitas revisões. Aguarde um minuto e tente de novo.' },
  });

  router.get('/me/summary', auth.requireAuth, async (req, res) => {
    const data = await tradingSummary(db, currentUser(req).id);
    res.set('Cache-Control', 'private, no-store').json({ success: true, data });
  });
  router.get('/me', auth.requireAuth, controller.listMine);
  router.get('/:id', auth.requireAuth, controller.getById);
  router.get('/:id/revisions', auth.requireAuth, controller.history);
  router.get('/:id/alternatives', auth.requireAuth, controller.alternatives);
  router.post('/:id/counter', auth.requireAuth, counterLimit, controller.counter);
  router.patch('/:id/status', auth.requireAuth, controller.changeStatus);

  return router;
}
