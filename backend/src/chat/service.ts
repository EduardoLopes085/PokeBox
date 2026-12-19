import { z } from 'zod';

import { AppError } from '../errors/AppError.js';
import type { PrismaClient } from '../generated/prisma/index.js';
import type { Db } from '../lib/prisma.js';
import { createOfferSchema } from '../schemas/offer.schema.js';
import { isPublicProfileVisible } from '../utils/accountStatus.js';
import { isBlocked } from './blocks.js';

export async function requireVerifiedChat(db: Db, userId: string, environment: string) {
  if (environment !== 'production') return;
  const user = await db.user.findUnique({
    where: { id: userId }, select: { emailVerified: true },
  });
  if (!user?.emailVerified) throw new AppError(403, 'Verifique seu e-mail para conversar.');
}

const PAGE_SIZE = 40;
const ARCHIVE_DELAY = 3 * 60 * 60 * 1000;
const version = createOfferSchema.shape.safetyAcceptance.shape.version.value;
export const chatConsent = (userId: string, offerId: string) =>
  ({ userId, offerId, context: 'CHAT' as const, version, revision: 1 });

const profanity = new Set(['merda', 'caralho', 'porra', 'puta', 'puto', 'vagabundo', 'vagabunda', 'fodase', 'foda', 'cu', 'buceta', 'babaca', 'fdp', 'pqp']);

export function containsProfanity(text: string) {
  const normalized = text.toLowerCase().normalize('NFKD').replace(/[\p{M}\p{Cf}]/gu, '');
  return normalized.split(/[^\p{L}\p{N}]+/u).some((word) => profanity.has(word));
}

export const sendSchema = z.strictObject({
  clientId: z.uuid(),
  text: z.string().trim().min(1).max(1000)
    .refine((text) => !/[\p{Cc}\p{Cs}]/u.test(text.replace(/\n/g, '')) && /[^\p{M}\p{Cf}\s]/u.test(text))
    .refine((text) => !containsProfanity(text)),
});

export function archiveAt(offer: {
  status: string;
  trade: { status: string; completedAt: Date | null } | null;
}) {
  if (offer.trade?.completedAt) return new Date(offer.trade.completedAt.getTime() + ARCHIVE_DELAY);
  if (['REJECTED', 'CANCELED'].includes(offer.status) ||
      ['REJECTED', 'CANCELED'].includes(offer.trade?.status ?? '')) return new Date(0);
  return null;
}

const participant = { id: true, username: true, accountStatus: true, deletedAt: true } as const;

export async function access(db: Db, userId: string, offerId: string, requireConsent = true) {
  const offer = await db.offer.findFirst({
    where: { id: offerId, OR: [{ proposerId: userId }, { listing: { collectionItem: { userId } } }] },
    select: {
      status: true,
      proposer: { select: participant },
      listing: { select: { collectionItem: { select: { user: { select: participant } } } } },
      trade: { select: { status: true, completedAt: true } },
      safetyAcceptances: { where: chatConsent(userId, offerId), select: { acceptedAt: true } },
    },
  });
  if (!offer) throw new AppError(404, 'Conversa não encontrada.');
  const other = offer.proposer.id === userId ? offer.listing.collectionItem.user : offer.proposer;
  const accepted = offer.safetyAcceptances.length > 0;
  if (requireConsent && !accepted) throw new AppError(403, 'Leia o aviso de segurança para acessar o chat.');
  const expires = archiveAt(offer);
  return {
    other,
    accepted,
    archived: !!expires && expires.getTime() <= Date.now(),
    archiveAt: expires && expires.getTime() > 0 ? expires : null,
  };
}

export async function history(db: Db, userId: string, offerId: string, before?: string) {
  const { other, accepted, archived, archiveAt } = await access(db, userId, offerId, false);
  if (!accepted) return { accepted: false };
  const cursor = before ? await db.chatMessage.findUnique({
    where: { id: before, offerId }, select: { id: true },
  }) : null;
  if (before && !cursor) throw new AppError(400, 'Página de mensagens inválida.');

  const rows = await db.chatMessage.findMany({
    where: { offerId },
    ...(cursor && { cursor, skip: 1 }),
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: PAGE_SIZE + 1,
    select: { id: true, createdAt: true, readAt: true, senderId: true, text: true },
  });
  const blockedByMe = !!await db.userBlock.findUnique({
    where: { blockerId_blockedId: { blockerId: userId, blockedId: other.id } },
  });
  const blocked = blockedByMe || !isPublicProfileVisible(other) || await isBlocked(db, userId, other.id);
  const messages = rows.slice(0, PAGE_SIZE).reverse().map(({ senderId, ...msg }) => ({ ...msg, mine: senderId === userId }));
  return {
    accepted, messages, archived, archiveAt, blocked, blockedByMe, partner: other.username,
    nextCursor: rows.length > PAGE_SIZE ? messages[0].id : null,
  };
}

export async function canWrite(db: Db, userId: string, offerId: string) {
  const { other, archived } = await access(db, userId, offerId);
  if (archived) throw new AppError(409, 'Conversa arquivada. O histórico continua disponível.');
  if (!isPublicProfileVisible(other) || await isBlocked(db, userId, other.id)) {
    throw new AppError(403, 'Envio de mensagens indisponível.');
  }
}

export async function send(prisma: PrismaClient, userId: string, offerId: string, data: z.infer<typeof sendSchema>) {
  return prisma.$transaction(async (tx) => {
    // Serializa envios do remetente mesmo em abas e negociações diferentes.
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
    const key = { senderId: userId, offerId, clientId: data.clientId };
    const previous = await tx.chatMessage.findUnique({ where: { offerId_senderId_clientId: key } });
    if (previous) {
      await access(tx, userId, offerId);
      if (previous.text !== data.text) throw new AppError(409, 'Este envio já foi processado.');
      return previous.id;
    }
    await canWrite(tx, userId, offerId);
    const count = await tx.chatMessage.count({
      where: { senderId: userId, createdAt: { gte: new Date(Date.now() - 10_000) } },
    });
    if (count >= 8) throw new AppError(429, 'Muitas mensagens. Aguarde alguns segundos.');
    const message = await tx.chatMessage.create({ data: { ...key, text: data.text, createdAt: new Date() } });
    return message.id;
  });
}
