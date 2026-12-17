import { createHash } from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import { Router, type Request, type RequestHandler } from 'express';

import type { AuthController } from '../controllers/AuthController.js';
import { currentUser } from '../utils/currentUser.js';
import type { AuthMiddleware } from '../middlewares/AuthMiddleware.js';

export interface AuthLimiters {
  login: RequestHandler;
  register: RequestHandler;
}

export function createAuthRoutes(auth: AuthMiddleware, controller: AuthController, limiters: AuthLimiters): Router {
  const router = Router();

  router.post('/register', limiters.register, controller.register);
  router.post('/login', limiters.login, controller.login);

  const limit = (count: number, keyGenerator?: (req: Request) => string) => rateLimit({
    windowMs: 3600000, limit: count, standardHeaders: 'draft-8', legacyHeaders: false,
    ...(keyGenerator && { keyGenerator }),
    message: { success: false, error: 'Limite de solicitações atingido. Tente mais tarde.' },
  });

  router.get('/password-options', (_req, res) => {
    res.json({ success: true, data: { enabled: Boolean(controller.passwords) } });
  });

  router.get('/verification-options', (_req, res) => {
    res.json({ success: true, data: { enabled: Boolean(controller.verification) } });
  });

  if (controller.passwords) {
    router.post('/forgot-password', limit(20), limit(5, req => {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      return createHash('sha256').update(email).digest('hex');
    }), controller.forgotPassword);
    router.post('/reset-password', limit(20), controller.resetPassword);
    router.patch('/change-password', auth.requireAuth, limit(10, req => currentUser(req).id), controller.changePassword);
  }

  if (controller.verification) {
    router.post('/verify-email', limit(60), controller.verifyEmail);
    router.post('/resend-verification', auth.requireAuth,
      limit(5, req => currentUser(req).id), limit(60), controller.resendVerification);
  }

  router.get('/me', auth.requireAuth, controller.me);

  router.get('/admin-check', auth.requireAuth, auth.requireRole('ADMIN'), (_req, res) => {
    res.status(200).json({ success: true, data: { message: 'acesso de admin ok' } });
  });

  return router;
}
