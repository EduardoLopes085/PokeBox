import type { PasswordService } from '../services/PasswordService.js';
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
    readonly passwords?: PasswordService,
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

  forgotPassword: RequestHandler = (req, res) => {
    const { email } = z.object({ email: z.string().trim().max(254).toLowerCase().pipe(z.email()) }).parse(req.body);
    res.status(202).json({ success: true, data: { message: 'Se houver uma conta disponível, enviaremos um link para o e-mail informado.' } });
    void this.passwords!.request(email).catch(() => {
      this.logger.warn({}, 'Falha ao processar solicitação de recuperação.');
    });
  };

  resetPassword: RequestHandler = async (req, res) => {
    const input = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/), newPassword: z.string() }).parse(req.body);
    await this.passwords!.reset(input.token, input.newPassword);
    res.status(200).json({ success: true, data: { changed: true } });
  };

  changePassword: RequestHandler = async (req, res) => {
    const input = z.object({ currentPassword: z.string().min(1), newPassword: z.string() }).parse(req.body);
    await this.passwords!.change(currentUser(req).id, input.currentPassword, input.newPassword);
    res.status(200).json({ success: true, data: { changed: true } });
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
