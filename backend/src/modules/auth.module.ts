import { PasswordService } from '../services/PasswordService.js';
import { Mailpit } from '../mail/Mailpit.js';
import { EmailVerificationService } from '../services/EmailVerificationService.js';
import { AuthController } from '../controllers/AuthController.js';
import { UserController } from '../controllers/UserController.js';
import { createAuthLimiter } from '../middlewares/rateLimit.js';
import { PrismaTransactionRunner } from '../repositories/PrismaTransactionRunner.js';
import { PrismaUnitOfWorkFactory } from '../repositories/PrismaUnitOfWorkFactory.js';
import { PrismaUserRepository } from '../repositories/PrismaUserRepository.js';
import { createAuthRoutes } from '../routes/auth.routes.js';
import { createUserRoutes } from '../routes/user.routes.js';
import { BcryptPasswordHasher } from '../security/PasswordHasher.js';
import { JwtTokenSigner } from '../security/TokenSigner.js';
import { AuthService } from '../services/AuthService.js';
import { UserService } from '../services/UserService.js';
import type { AppModule, Infra } from './types.js';

const SALT_ROUNDS = 12;

export function buildAuthModule(infra: Infra): AppModule {
  const users = new PrismaUserRepository(infra.prisma);
  const hasher = new BcryptPasswordHasher(SALT_ROUNDS);
  const tokens = new JwtTokenSigner(infra.env.JWT_SECRET, infra.env.JWT_EXPIRES_IN);

  const { NODE_ENV, MAILPIT_URL, LOCAL_APP_URL } = infra.env;
  const mailer = NODE_ENV !== 'production' && MAILPIT_URL && LOCAL_APP_URL
    ? new Mailpit(MAILPIT_URL, LOCAL_APP_URL)
    : undefined;
  const verification = mailer && new EmailVerificationService(infra.prisma, mailer);
  const passwords = mailer && new PasswordService(infra.prisma, hasher, mailer, infra.logger);
  const authController = new AuthController(new AuthService(users, hasher, tokens), infra.logger, verification, passwords);
  const unitOfWork = new PrismaUnitOfWorkFactory(new PrismaTransactionRunner(infra.prisma));
  const userController = new UserController(new UserService(users, unitOfWork));
  const limiters = {
    login: createAuthLimiter(infra.env.AUTH_RATE_LIMIT),
    register: createAuthLimiter(infra.env.AUTH_RATE_LIMIT),
  };

  return {
    routes: [
      { path: '/auth', router: createAuthRoutes(infra.auth, authController, limiters) },
      { path: '/user', router: createUserRoutes(infra.auth, userController) },
    ],
  };
}
