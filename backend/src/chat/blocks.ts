import type { Db } from '../lib/prisma.js';

export async function isBlocked(db: Db, first: string, second: string): Promise<boolean> {
  const block = await db.userBlock.findFirst({
    where: { OR: [{ blockerId: first, blockedId: second }, { blockerId: second, blockedId: first }] },
    select: { blockerId: true },
  });
  return !!block;
}
