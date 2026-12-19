import { ConflictError } from '../errors/domainErrors.js';
import type { ListingStatus } from '../generated/prisma/index.js';

export interface AuctionDates {
  auctionEndsAt?: Date | null;
  auctionDecisionEndsAt?: Date | null;
}

type AuctionAction = 'CREATE' | 'REVISE' | 'CANCELED' | 'ACCEPTED' | 'REJECTED';
const HOUR = 3_600_000;

export function auctionDates(hours: 24 | 48 | 72, now = Date.now()) {
  return {
    auctionEndsAt: new Date(now + hours * HOUR),
    auctionDecisionEndsAt: new Date(now + (hours + 24) * HOUR),
  };
}

// O relógio do servidor decide inclusive quando a rotina de encerramento atrasar.
export function assertAuctionAction(
  listing: AuctionDates & { status: ListingStatus },
  action: AuctionAction,
  now = Date.now(),
): void {
  if (!listing.auctionEndsAt) return;
  if (listing.status !== 'ACTIVE' || !listing.auctionDecisionEndsAt || now >= listing.auctionDecisionEndsAt.getTime()) {
    throw new ConflictError('Este leilão já foi encerrado para propostas e escolhas.');
  }
  if (action === 'REJECTED') {
    throw new ConflictError('No leilão, escolha uma proposta após o prazo. As demais serão encerradas automaticamente.');
  }
  const open = now < listing.auctionEndsAt.getTime();
  if (action === 'ACCEPTED' && open) {
    throw new ConflictError('Aguarde o fim do prazo de propostas para escolher a vencedora.');
  }
  if (action !== 'ACCEPTED' && !open) {
    throw new ConflictError('O prazo para enviar, editar ou retirar propostas já terminou.');
  }
}
