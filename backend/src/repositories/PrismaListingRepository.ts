import type { Db } from '../lib/prisma.js';
import { USABLE_STATUSES } from '../utils/accountStatus.js';
import type { ListingCounts } from '../utils/collectionRules.js';
import { isOpenStatus, OPEN_STATUSES, PUBLIC_STATUSES } from '../utils/listingRules.js';
import { cardWhere, listingOrderBy } from '../utils/listingSearch.js';
import type { PageWindow } from '../utils/pagination.js';
import {
  listingInclude,
  type ActiveListingFilters,
  type ListingChanges,
  type ListingRef,
  type ListingRepository,
  type ListingWithItem,
  type NewListing,
  type OpenListing,
} from './ListingRepository.js';

const newestFirst = [{ createdAt: 'desc' }, { id: 'asc' }] as const;

export class PrismaListingRepository implements ListingRepository {
  constructor(private readonly db: Db) {}

  async hasOffers(listingId: string, db: Db = this.db): Promise<boolean> {
    return Boolean(await db.offer.findFirst({ where: { listingId }, select: { id: true } }));
  }

  async findActive({
    auction,
    cardId,
    username,
    q,
    condition,
    finish,
    firstEdition,
    setId,
    type,
    rarity,
    city,
    state,
    wishlistUserId,
    sort,
    withInTrade = false,
    skip = 0,
    take,
  }: ActiveListingFilters): Promise<ListingWithItem[]> {
    const now = new Date();
    const regionalListingIds = state
      ? await this.db.$queryRaw<Array<{ id: string }>>`
          SELECT listing."id"
          FROM "Listing" AS listing
          JOIN "CollectionItem" AS item ON item."id" = listing."collectionItemId"
          JOIN "User" AS owner ON owner."id" = item."userId"
          WHERE owner."regionalDiscoveryEnabled" = TRUE
            AND owner."deletedAt" IS NULL
            AND owner."accountStatus" = ANY(${USABLE_STATUSES}::"AccountStatus"[])
            AND upper(trim(COALESCE(listing."state", owner."state"))) = ${state}
            AND (${city ?? null}::text IS NULL OR lower(unaccent(trim(COALESCE(listing."city", owner."city")))) = lower(unaccent(trim(${city ?? null}::text))))
        `.then((rows) => rows.map(({ id }) => id))
      : undefined;
    if (regionalListingIds?.length === 0) return [];

    return this.db.listing.findMany({
      where: {
        ...(regionalListingIds ? { id: { in: regionalListingIds } } : {}),
        ...(auction === undefined ? {} : { auctionEndsAt: auction ? { not: null } : null }),
        OR: [
          { auctionEndsAt: null },
          { status: 'IN_TRADE' },
          { auctionEndsAt: { gt: now } },
          { auctionDecisionEndsAt: { gt: now }, offers: { some: { status: 'PROPOSED' } } },
        ],
        status: withInTrade ? { in: [...PUBLIC_STATUSES] } : 'ACTIVE',
        collectionItem: {
          cardId,
          condition,
          finish,
          firstEdition,
          card: {
            ...cardWhere({ q, setId, type, rarity }),
            ...(wishlistUserId ? { wishlistItems: { some: { userId: wishlistUserId } } } : {}),
          },
          user: {
            username,
            deletedAt: null,
            accountStatus: { in: USABLE_STATUSES },
          },
        },
      },
      include: listingInclude,
      // O enum do PostgreSQL ordena ACTIVE antes de IN_TRADE.
      orderBy: withInTrade ? [{ status: 'asc' }, ...listingOrderBy(sort)] : listingOrderBy(sort),
      skip,
      take,
    });
  }

  findByOwner(userId: string, { skip, take }: Partial<PageWindow> = {}): Promise<ListingWithItem[]> {
    return this.db.listing.findMany({
      where: { collectionItem: { userId } },
      include: listingInclude,
      orderBy: [...newestFirst],
      skip,
      take,
    });
  }

  async findWishlistCardIds(userId: string, cardIds: string[]): Promise<string[]> {
    const rows = await this.db.wishlistItem.findMany({
      where: { userId, cardId: { in: cardIds } },
      select: { cardId: true },
    });
    return rows.map(({ cardId }) => cardId);
  }

  findById(id: string, db: Db = this.db): Promise<ListingWithItem | null> {
    return db.listing.findUnique({ where: { id }, include: listingInclude });
  }

  findOpenByItem(collectionItemId: string, db: Db = this.db): Promise<OpenListing[]> {
    return db.listing.findMany({
      where: { collectionItemId, status: { in: [...OPEN_STATUSES] } },
      select: { id: true, quantity: true, status: true, auctionEndsAt: true },
      orderBy: [...newestFirst],
    });
  }

  async sumOpenByItem(collectionItemId: string, db: Db = this.db, exceptId?: string): Promise<number> {
    const result = await db.listing.aggregate({
      where: {
        collectionItemId,
        status: { in: [...OPEN_STATUSES] },
        id: exceptId ? { not: exceptId } : undefined,
      },
      _sum: { quantity: true },
    });

    return result._sum.quantity ?? 0;
  }

  async countByItem(collectionItemId: string, db: Db = this.db): Promise<ListingCounts> {
    const groups = await db.listing.groupBy({
      by: ['status'],
      where: { collectionItemId },
      _count: { _all: true },
    });

    return groups.reduce(
      (counts, group) => ({
        open: counts.open + (isOpenStatus(group.status) ? group._count._all : 0),
        total: counts.total + group._count._all,
      }),
      { open: 0, total: 0 },
    );
  }

  create(data: NewListing, db: Db = this.db): Promise<ListingWithItem> {
    return db.listing.create({ data, include: listingInclude });
  }

  update(id: string, data: ListingChanges, db: Db = this.db): Promise<ListingWithItem> {
    return db.listing.update({ where: { id }, data, include: listingInclude });
  }

  findOpenByUserAndCard(userId: string, cardId: string): Promise<ListingRef[]> {
    return this.db.listing.findMany({
      where: { status: { in: [...OPEN_STATUSES] }, collectionItem: { userId, cardId } },
      select: { id: true, status: true },
      orderBy: [...newestFirst],
    });
  }

  async closeOpenByOwner(userId: string, db: Db = this.db): Promise<number> {
    const { count } = await db.listing.updateMany({
      where: { status: { in: [...OPEN_STATUSES] }, collectionItem: { userId } },
      data: { status: 'CLOSED' },
    });
    return count;
  }
}
