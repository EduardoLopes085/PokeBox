import { z } from 'zod';
import type { EmailVerificationService } from '../services/EmailVerificationService.js';
import type { Logger } from '../lib/logger.js';
import type { RequestHandler } from 'express';

import { loginSchema, registerSchema } from '../schemas/auth.schema.js';
import type { AuthService } from '../services/AuthService.js';
import { currentUser } from '../utils/currentUser.js';

export type AuthActions = Pick<AuthService, 'register' | 'login'>;

export class AuthController {
  constructor(
    private readonly auth: AuthActions,
    private readonly logger: Logger,
    readonly verification?: EmailVerificationService,
  ) {}

  register: RequestHandler = async (req, res) => {
    const input = registerSchema.parse(req.body);
    const { user, token } = await this.auth.register(input);

    if (this.verification) {
      let verificationStatus = 'sent';
      try {
        await this.verification.send(user);
      } catch {
        this.logger.warn({}, 'Cadastro criado, mas a confirmação de e-mail não foi enviada.');
        verificationStatus = 'failed';
      }
      res.status(201).json({ success: true, data: { user: { ...user, verificationStatus }, token } });
      return;
    }
    res.status(201).json({ success: true, data: { user, token } });
  };

  login: RequestHandler = async (req, res) => {
    const input = loginSchema.parse(req.body);
    const { user, token } = await this.auth.login(input);

    res.status(200).json({ success: true, data: { user, token } });
  };

  verifyEmail: RequestHandler = async (req, res) => {
    const { token } = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) }).parse(req.body);
    await this.verification!.confirm(token);
    res.status(200).json({ success: true, data: { verified: true } });
  };

  resendVerification: RequestHandler = async (req, res) => {
    await this.verification!.send(currentUser(req));
    res.status(200).json({ success: true, data: { sent: true } });
  };

  me: RequestHandler = (req, res) => {
    const user = currentUser(req);
    const pending = this.verification && user.accountStatus === 'PENDING_VERIFICATION';
    res.status(200).json({ success: true, data: { user: pending ? { ...user, verificationStatus: 'pending' } : user } });
  };
}
