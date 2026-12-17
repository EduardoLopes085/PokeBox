import { rateLimit } from 'express-rate-limit';
import { Router, type RequestHandler } from 'express';

import type { AuthController } from '../controllers/AuthController.js';
import type { AuthMiddleware } from '../middlewares/AuthMiddleware.js';

export interface AuthLimiters {
  login: RequestHandler;
  register: RequestHandler;
}

export function createAuthRoutes(auth: AuthMiddleware, controller: AuthController, limiters: AuthLimiters): Router {
  const router = Router();

  router.post('/register', limiters.register, controller.register);
  router.post('/login', limiters.login, controller.login);

  if (controller.verification) {
    const limit = (count: number) => rateLimit({
      windowMs: 3600000, limit: count, standardHeaders: 'draft-8', legacyHeaders: false,
      message: { success: false, error: 'Limite de solicitações atingido. Tente mais tarde.' },
    });
    router.post('/verify-email', limit(60), controller.verifyEmail);
    router.post('/resend-verification', auth.requireAuth, limit(5), controller.resendVerification);
  }

  router.get('/me', auth.requireAuth, controller.me);

  router.get('/admin-check', auth.requireAuth, auth.requireRole('ADMIN'), (_req, res) => {
    res.status(200).json({ success: true, data: { message: 'acesso de admin ok' } });
  });

  return router;
}
