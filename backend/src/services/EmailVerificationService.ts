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
    const now = Date.now();
    await this.db.$transaction(async tx => {
      // Serialize issuance for the same account, including simultaneous resends.
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${id} FOR UPDATE`;
      const user = await tx.user.findFirst({
        where: { id, email, accountStatus: 'PENDING_VERIFICATION', deletedAt: null, emailVerified: false },
        select: { emailVerification: { select: { createdAt: true } } },
      });
      if (!user) throw new AppError(409, 'Não há confirmação pendente para esta conta.');
      if (user.emailVerification && now - user.emailVerification.createdAt.getTime() < 60000) {
        throw new AppError(429, 'Aguarde um minuto antes de solicitar outro link.');
      }
      const data = { email, tokenHash, createdAt: new Date(now), expiresAt: new Date(now + 86400000) };
      await tx.emailVerification.upsert({ where: { userId: id }, create: { userId: id, ...data }, update: data });
    });

    try {
      await this.mailer.sendVerification(email, token);
    } catch {
      await this.db.emailVerification.deleteMany({ where: { userId: id, tokenHash } });
      throw new AppError(503, 'Não foi possível enviar o e-mail. Tente novamente.');
    }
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
    });
  }
}
