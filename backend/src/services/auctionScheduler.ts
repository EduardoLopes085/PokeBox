import type { PrismaClient } from '../generated/prisma/index.js';
import type { Infra } from '../modules/types.js';
import { PrismaCollectionRepository } from '../repositories/PrismaCollectionRepository.js';
import { PrismaListingRepository } from '../repositories/PrismaListingRepository.js';
import { PrismaOfferRepository } from '../repositories/PrismaOfferRepository.js';
import { ListingChangeApplier } from './ListingChangeApplier.js';

export async function closeExpiredAuctions(prisma: PrismaClient, now = new Date()): Promise<number> {
  const candidates = await prisma.listing.findMany({
    where: {
      status: { in: ['ACTIVE', 'PAUSED'] },
      auctionEndsAt: { lte: now },
      OR: [
        { auctionDecisionEndsAt: { lte: now } },
        { offers: { none: { status: 'PROPOSED' } } },
      ],
    },
    select: { id: true, collectionItemId: true },
    orderBy: [{ auctionEndsAt: 'asc' }, { id: 'asc' }],
    take: 50,
  });
  let closed = 0;
  for (const candidate of candidates) {
    const changed = await prisma.$transaction(async (tx) => {
      // Mesmo bloqueio usado na criação, edição e escolha, inclusive entre instâncias.
      await new PrismaCollectionRepository(tx).lockById(candidate.collectionItemId);
      const listings = new PrismaListingRepository(tx);
      const listing = await listings.findById(candidate.id);
      if (!listing?.auctionEndsAt || listing.auctionEndsAt > now) return false;
      if (listing.status !== 'ACTIVE' && listing.status !== 'PAUSED') return false;
      if (listing._count.offers && listing.auctionDecisionEndsAt && listing.auctionDecisionEndsAt > now) return false;
      await new ListingChangeApplier(listings, new PrismaOfferRepository(tx)).apply(listing, { status: 'CLOSED' });
      return true;
    });
    if (changed) closed++;
  }
  return closed;
}

export function scheduleAuctions({ prisma, logger }: Pick<Infra, 'prisma' | 'logger'>) {
  let running = false;
  async function run() {
    if (running) return;
    running = true;
    try {
      await closeExpiredAuctions(prisma);
    } catch (error) {
      logger.error({ err: error }, 'Falha ao encerrar leilões expirados');
    } finally {
      running = false;
    }
  }
  void run();
  const timer = setInterval(run, 60_000);
  timer.unref();
  return () => clearInterval(timer);
}
