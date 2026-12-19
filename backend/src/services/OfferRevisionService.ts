import { createHash } from 'node:crypto';
import { AppError } from '../errors/AppError.js';
import { ConflictError, NotFoundError } from '../errors/domainErrors.js';
import type { PrismaClient } from '../generated/prisma/index.js';
import type { Db } from '../lib/prisma.js';
import { listingInclude } from '../repositories/ListingRepository.js';
import { offerInclude, type OfferWithDetails } from '../repositories/OfferRepository.js';
import { PrismaCollectionRepository } from '../repositories/PrismaCollectionRepository.js';
import { PrismaOfferRepository, saveRevision } from '../repositories/PrismaOfferRepository.js';
import type { CounterOfferInput } from '../schemas/offer.schema.js';
import { assertAuctionAction } from '../utils/auctionRules.js';
import { toListingResponse } from '../utils/listingRules.js';
import { assertCanPropose, assertListingActive, assertOfferItem, authorSide, toOfferResponse } from '../utils/offerRules.js';

const stale = () => new ConflictError('A proposta mudou. Confira a revisão mais recente antes de responder.');

async function participantOffer(db: Db, id: string, userId: string) {
  const offer = await db.offer.findFirst({
    where: { id, OR: [{ proposerId: userId }, { listing: { collectionItem: { userId } } }] },
    include: offerInclude,
  });
  if (!offer) throw new NotFoundError('Oferta não encontrada');
  return offer;
}

function assertCanRevise(offer: OfferWithDetails, userId: string) {
  if (offer.status !== 'PROPOSED') throw stale();
  const auction = Boolean(offer.listing.auctionEndsAt);
  const proposer = userId === offer.proposerId;
  if (auction ? !proposer : proposer !== (authorSide(offer.revision, false) === 'OWNER')) {
    throw new AppError(403, 'Agora é a vez da outra pessoa.');
  }
  assertListingActive(offer.listing);
  assertAuctionAction(offer.listing, 'REVISE');
}

function publicCopies(userId: string) {
  return { auctionEndsAt: null, status: 'ACTIVE' as const, quantity: { gt: 0 }, collectionItem: { userId } };
}

async function checkTerms(db: Db, current: OfferWithDetails, userId: string, input: CounterOfferInput) {
  const previous = new Map(current.items.map(item => [item.collectionItemId, item.quantity]));
  const unchanged = current.quantity === input.quantity && previous.size === input.items.length &&
    input.items.every(item => previous.get(item.collectionItemId) === item.quantity);
  if (unchanged) throw new AppError(422, 'Altere as cartas ou quantidades. Para conversar, use o chat.');

  if (current.proposerId === userId) return;
  // An owner may request only already offered copies or quantities advertised publicly.
  const requested = input.items.filter(item => item.quantity > (previous.get(item.collectionItemId) ?? 0));
  if (!requested.length) return;
  const listings = await db.listing.findMany({
    where: { ...publicCopies(current.proposerId), collectionItemId: { in: requested.map(item => item.collectionItemId) } },
    select: { collectionItemId: true, quantity: true },
  });
  if (requested.some(item => !listings.some(l => l.collectionItemId === item.collectionItemId && l.quantity >= item.quantity))) {
    throw new AppError(422, 'Escolha apenas cartas e quantidades oferecidas ou anunciadas pelo interessado.');
  }
}

export class OfferRevisionService {
  constructor(private readonly prisma: PrismaClient) {}

  async history(userId: string, id: string) {
    const offer = await participantOffer(this.prisma, id, userId);
    const rows = await this.prisma.offerRevision.findMany({
      where: { offerId: id }, orderBy: { revision: 'asc' },
    });
    return rows.map(({ revision, authorId, createdAt, terms }) => ({
      ...(terms as object), revision, createdAt, authorSide: authorId === offer.proposerId ? 'PROPOSER' : 'OWNER',
    }));
  }

  async alternatives(userId: string, id: string) {
    const offer = await participantOffer(this.prisma, id, userId);
    if (offer.proposerId === userId) throw new AppError(403, 'Use sua própria coleção.');
    assertCanRevise(offer, userId);
    await new PrismaOfferRepository(this.prisma).assertNegotiable(offer.proposerId, userId);
    const rows = await this.prisma.listing.findMany({
      where: publicCopies(offer.proposerId), take: 50, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], include: listingInclude,
    });
    return rows.map(row => toListingResponse(row));
  }

  async counter(userId: string, id: string, input: CounterOfferInput) {
    const found = await participantOffer(this.prisma, id, userId);
    const { clientId, quantity, items, expectedRevision, safetyAcceptance } = input;
    const requestHash = createHash('sha256').update(JSON.stringify(input)).digest('hex');
    const offer = await this.prisma.$transaction(async (db) => {
      const offers = new PrismaOfferRepository(db);
      const locked = await new PrismaCollectionRepository(db).lockInOrder([
        found.listing.collectionItemId,
        ...found.items.flatMap(i => i.collectionItemId ? [i.collectionItemId] : []),
        ...items.map(i => i.collectionItemId),
      ]);
      if (!await offers.lockById(id)) throw new NotFoundError('Oferta não encontrada');
      const current = await participantOffer(db, id, userId);
      const replay = await db.offerRevision.findUnique({
        where: { offerId_authorId_clientId: { offerId: id, authorId: userId, clientId } },
      });
      if (replay && replay.requestHash === requestHash && replay.revision === current.revision) return current;
      if (replay || expectedRevision !== current.revision || found.revision !== current.revision) throw stale();

      assertCanRevise(current, userId);
      const { listing, proposerId } = current;
      await offers.assertNegotiable(proposerId, listing.collectionItem.userId);
      assertCanPropose({ listing, proposerId, quantity });
      await checkTerms(db, current, userId, input);
      const copies = await db.collectionItem.findMany({
        where: { userId: proposerId, id: { in: items.map(i => i.collectionItemId) } },
        select: { id: true, cardId: true, condition: true, finish: true, firstEdition: true },
      });
      const create = items.map(({ collectionItemId, quantity: requested }) => {
        const item = locked.get(collectionItemId);
        const copy = copies.find(c => c.id === collectionItemId);
        if (!item || !copy) throw new AppError(422, 'Uma carta não está mais disponível.');
        assertOfferItem({ item, proposerId, requested });
        const { cardId, condition, finish, firstEdition } = copy;
        return { collectionItemId, quantity: requested, cardId, condition, finish, firstEdition };
      });
      const revision = current.revision + 1;
      assertAuctionAction(listing, 'REVISE');
      await db.offerItem.deleteMany({ where: { offerId: id } });
      const updated = await db.offer.update({
        where: { id, revision: expectedRevision, status: 'PROPOSED' },
        data: {
          quantity, revision, message: input.message ?? null, items: { create },
          safetyAcceptances: { create: { userId, context: 'PROPOSAL', version: safetyAcceptance.version, revision } },
        },
        include: offerInclude,
      });
      await saveRevision(db, updated, userId, clientId, requestHash);
      return updated;
    });
    return toOfferResponse(offer);
  }
}
