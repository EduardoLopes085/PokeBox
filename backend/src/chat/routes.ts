import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';

import type { Infra } from '../modules/types.js';
import { createOfferSchema, offerIdSchema } from '../schemas/offer.schema.js';
import { access, chatConsent, history, requireVerifiedChat } from './service.js';

const consentSchema = createOfferSchema.pick({ safetyAcceptance: true });
const reportSchema = z.strictObject({
  reason: z.enum(['FRAUD', 'ABUSE', 'SPAM', 'OTHER']),
  details: z.string().trim().max(500).optional(),
});

export function chatRouter({ auth, prisma, env }: Infra) {
  const router = Router();
  router.use(auth.requireAuth);
  router.use(rateLimit({
    limit: 150, windowMs: 60_000, keyGenerator: (req) => req.user!.id,
    message: { success: false, error: 'Muitas solicitações. Aguarde um minuto.' },
  }));

  router.get('/unread', async (req, res) => {
    const userId = req.user!.id;
    const rows = await prisma.chatMessage.groupBy({
      by: ['offerId'],
      where: {
        readAt: null,
        senderId: { not: userId },
        offer: { OR: [{ proposerId: userId }, { listing: { collectionItem: { userId } } }] },
      },
      _count: { _all: true },
    });
    const byOffer = Object.fromEntries(rows.map(({ offerId, _count }) => [offerId, _count._all]));
    const total = rows.reduce((sum, row) => sum + row._count._all, 0);
    res.json({ success: true, data: { byOffer, total } });
  });

  router.use(async (req, _res, next) => {
    await requireVerifiedChat(prisma, req.user!.id, env.NODE_ENV);
    next();
  });

  router.get('/:id', async (req, res) => {
    const { id } = offerIdSchema.parse(req.params);
    const before = z.uuid().optional().parse(req.query.before);
    const data = await history(prisma, req.user!.id, id, before);
    res.set('Cache-Control', 'private, no-store').json({ success: true, data });
  });

  router.post('/:id/accept', async (req, res) => {
    const { id } = offerIdSchema.parse(req.params);
    const userId = req.user!.id;
    consentSchema.parse(req.body);
    await access(prisma, userId, id, false);
    const create = chatConsent(userId, id);
    await prisma.safetyAcceptance.upsert({
      where: { offerId_userId_context_version_revision: create }, create, update: {},
    });
    res.json({ success: true, data: { accepted: true } });
  });

  router.post('/:id/block', async (req, res) => {
    const { id } = offerIdSchema.parse(req.params);
    const { blocked } = z.strictObject({ blocked: z.boolean() }).parse(req.body);
    const userId = req.user!.id;
    const { other } = await access(prisma, userId, id);
    const key = { blockerId: userId, blockedId: other.id };
    await prisma.$transaction(async (tx) => {
      // Espera os envios em curso da dupla, inclusive em outras propostas.
      await tx.$queryRaw`SELECT id FROM "User" WHERE id IN (${userId}, ${other.id}) ORDER BY id FOR UPDATE`;
      if (blocked) {
        await tx.userBlock.upsert({ where: { blockerId_blockedId: key }, create: key, update: {} });
      } else {
        await tx.userBlock.deleteMany({ where: key });
      }
    });
    res.json({ success: true, data: { blocked } });
  });

  router.post('/:id/report', async (req, res) => {
    const { id } = offerIdSchema.parse(req.params);
    const data = reportSchema.parse(req.body);
    const reporterId = req.user!.id;
    await access(prisma, reporterId, id);
    const key = { offerId: id, reporterId };
    await prisma.chatReport.upsert({
      where: { offerId_reporterId: key }, create: { ...key, ...data }, update: {},
    });
    res.json({ success: true, data: { received: true } });
  });

  return router;
}
