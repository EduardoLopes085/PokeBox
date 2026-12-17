import { createHash, randomBytes } from 'node:crypto';
import { AppError } from '../errors/AppError.js';
import type { PrismaClient } from '../generated/prisma/index.js';
import type { Logger } from '../lib/logger.js';
import type { Mailer } from '../mail/Mailpit.js';
import { passwordError } from '../schemas/password.rule.js';
import type { PasswordHasher } from '../security/PasswordHasher.js';
import { USABLE_STATUSES } from '../utils/accountStatus.js';

const digest = (token: string) => createHash('sha256').update(token).digest('hex');
const eligible = { deletedAt: null, accountStatus: { in: USABLE_STATUSES } };
const credentials = { id: true, email: true, username: true, passwordHash: true, tokenVersion: true } as const;
type Account = { id: string; email: string; username: string; passwordHash: string; tokenVersion: number };
const invalid = () => new AppError(400, 'Link inválido, expirado ou já utilizado.');

export class PasswordService {
  constructor(
    private readonly db: PrismaClient,
    private readonly hasher: PasswordHasher,
    private readonly mailer: Mailer,
    private readonly logger: Logger,
  ) {}

  async request(email: string) {
    const token = randomBytes(32).toString('hex');
    const tokenHash = digest(token);
    const account = await this.db.$transaction(async tx => {
      // Serialize issuance with password changes. Never hold a lock during mail delivery.
      const [user] = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "User" WHERE email = ${email} FOR UPDATE`;
      if (!user) return;
      const current = await tx.user.findFirst({
        where: { id: user.id, email, ...eligible }, select: { id: true, tokenVersion: true },
      });
      if (!current) return;
      const data = { pendingHash: tokenHash };
      await tx.passwordReset.upsert({
        where: { userId: user.id }, update: data, create: { userId: user.id, ...data },
      });
      return current;
    });
    if (!account) return;
    const pending = { userId: account.id, pendingHash: tokenHash };
    try {
      await this.mailer.sendReset(email, token);
    } catch (error) {
      await this.db.passwordReset.updateMany({ where: pending, data: { pendingHash: null } });
      throw error;
    }
    // A newer request replaces pendingHash. A password change deletes the entire row.
    await this.db.passwordReset.updateMany({
      where: { ...pending, user: { ...eligible, email, tokenVersion: account.tokenVersion } },
      data: { tokenHash, expiresAt: new Date(Date.now() + 15 * 60_000), pendingHash: null },
    });
  }

  async reset(token: string, password: string) {
    const tokenHash = digest(token);
    const entry = await this.db.passwordReset.findFirst({
      where: { tokenHash, expiresAt: { gt: new Date() }, user: eligible },
      select: { user: { select: credentials } },
    });
    if (!entry) throw invalid();
    await this.replace(entry.user, password, tokenHash);
  }

  async change(id: string, currentPassword: string, password: string) {
    const user = await this.db.user.findFirst({ where: { id, ...eligible }, select: credentials });
    if (!user || !await this.hasher.compare(currentPassword, user.passwordHash)) {
      throw new AppError(403, 'Senha atual incorreta.');
    }
    await this.replace(user, password);
  }

  private async replace(user: Account, password: string, tokenHash?: string) {
    const error = passwordError(password, user);
    if (error) throw new AppError(422, error);
    if (await this.hasher.compare(password, user.passwordHash)) {
      throw new AppError(422, 'A nova senha precisa ser diferente da atual.');
    }
    const passwordHash = await this.hasher.hash(password);
    await this.db.$transaction(async tx => {
      const updated = await tx.user.updateMany({
        where: { id: user.id, email: user.email, tokenVersion: user.tokenVersion, ...eligible },
        data: { passwordHash, tokenVersion: { increment: 1 } },
      });
      if (!updated.count) throw tokenHash ? invalid() : new AppError(409, 'Sua conta mudou. Entre novamente.');
      const removed = await tx.passwordReset.deleteMany({
        where: { userId: user.id, ...(tokenHash && { tokenHash, expiresAt: { gt: new Date() } }) },
      });
      if (tokenHash && !removed.count) throw invalid();
    });
    try {
      await this.mailer.sendPasswordChanged(user.email);
    } catch {
      this.logger.warn({}, 'Senha alterada, mas o aviso por e-mail falhou.');
    }
  }
}
