import { createHash, randomBytes } from 'node:crypto';
import { AppError } from '../errors/AppError.js';
import type { PrismaClient } from '../generated/prisma/index.js';
import type { Mailer } from '../mail/Mailpit.js';

const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const invalid = () => new AppError(400, 'Link inválido, já utilizado ou expirado.');

export class EmailVerificationService {
  constructor(private readonly db: PrismaClient, private readonly mailer: Mailer) {}

  async send({ id, email }: { id: string; email: string }) {
    const token = randomBytes(32).toString('hex');
    const tokenHash = hash(token);
    const eligible = { id, email, accountStatus: 'PENDING_VERIFICATION' as const, deletedAt: null, emailVerified: false };
    await this.db.$transaction(async tx => {
      // Serialize issuance for the same account, including simultaneous resends.
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${id} FOR UPDATE`;
      const user = await tx.user.findFirst({
        where: eligible,
        select: {
          emailVerification: { select: { createdAt: true } },
          pendingEmailVerification: { select: { createdAt: true } },
        },
      });
      if (!user) throw new AppError(409, 'Não há confirmação pendente para esta conta.');
      const now = new Date();
      // A reservation abandoned by a stopped process expires after the same cooldown.
      if ([user.emailVerification, user.pendingEmailVerification].some(row =>
        row && now.getTime() - row.createdAt.getTime() < 60000)) {
        throw new AppError(429, 'Aguarde um minuto antes de solicitar outro link.');
      }
      const data = { tokenHash, createdAt: now };
      await tx.pendingEmailVerification.upsert({ where: { userId: id }, create: { userId: id, ...data }, update: data });
    });

    const attempt = { userId: id, tokenHash };
    try {
      await this.mailer.sendVerification(email, token);
    } catch {
      await this.db.pendingEmailVerification.deleteMany({ where: attempt });
      throw new AppError(503, 'Não foi possível enviar o e-mail. Tente novamente.');
    }

    const activated = await this.db.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${id} FOR UPDATE`;
      const reservation = await tx.pendingEmailVerification.deleteMany({ where: attempt });
      if (!reservation.count || !await tx.user.count({ where: eligible })) return false;
      const now = Date.now();
      const data = { email, tokenHash, createdAt: new Date(now), expiresAt: new Date(now + 86400000) };
      await tx.emailVerification.upsert({ where: { userId: id }, create: { userId: id, ...data }, update: data });
      return true;
    });
    if (!activated) throw new AppError(409, 'A solicitação de confirmação não está mais disponível.');
  }

  async confirm(token: string) {
    const tokenHash = hash(token);
    await this.db.$transaction(async tx => {
      const entry = await tx.emailVerification.findUnique({ where: { tokenHash } });
      if (!entry) throw invalid();
      const updated = await tx.user.updateMany({
        where: { id: entry.userId, email: entry.email, accountStatus: 'PENDING_VERIFICATION', deletedAt: null, emailVerified: false },
        data: { emailVerified: true, accountStatus: 'ACTIVE' },
      });
      if (!updated.count) throw invalid();
      const consumed = await tx.emailVerification.deleteMany({ where: { tokenHash, expiresAt: { gt: new Date() } } });
      if (!consumed.count) throw invalid();
      await tx.pendingEmailVerification.deleteMany({ where: { userId: entry.userId } });
    });
  }
}
