import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { closeExpiredAuctions } from '../../src/services/auctionScheduler.js';
import { auctionDates } from '../../src/utils/auctionRules.js';
import { addItem, bearer, confirmTrade, makeOffer, PROFESSOR_OAK } from './support/flows.js';
import { registerUser, startTestApp, type TestApp, type TestUser } from './support/testApp.js';

let ctx: TestApp;
const DAY = 86_400_000;

beforeAll(async () => { ctx = await startTestApp(); });
afterAll(() => ctx.close());

async function openAuction() {
  const owner = await registerUser(ctx.app);
  const item = await addItem(ctx.app, owner);
  const result = await request(ctx.app).post('/listings').set(bearer(owner))
    .send({ collectionItemId: item.id, quantity: 1, auctionHours: 24 }).expect(201);
  const listing = result.body.data.listing;
  expect(Date.parse(listing.auctionDecisionEndsAt) - Date.parse(listing.auctionEndsAt)).toBe(DAY);
  return { owner, item, id: listing.id as string };
}

async function bid(id: string) {
  const proposer = await registerUser(ctx.app);
  const copy = await addItem(ctx.app, proposer, { cardId: PROFESSOR_OAK, finish: 'NORMAL', quantity: 2 });
  const offer = await makeOffer(ctx.app, proposer, id, [{ collectionItemId: copy.id, quantity: 1 }]);
  return { proposer, copy, offer };
}

function advance(id: string, days: number) {
  return ctx.container.infra.prisma.listing.update({
    where: { id },
    data: auctionDates(24, Date.now() - days * DAY - 1000),
  });
}

function change(user: TestUser, offerId: string, status: string, expectedRevision = 1) {
  return request(ctx.app).patch(`/offers/${offerId}/status`).set(bearer(user)).send({ status, expectedRevision });
}

test('leilão privado permite edição apenas ao interessado e não encerra após retirada', async () => {
  const { id, owner } = await openAuction();
  const { proposer, copy, offer } = await bid(id);
  const page = await request(ctx.app).get(`/listings/${id}`).expect(200);
  expect(page.body.data.listing.auctionBidCount).toBe(1);
  expect(page.text).not.toContain(proposer.username);
  expect(page.text).not.toContain(copy.id);
  expect(page.text).not.toContain(offer.id);
  const edit = (user: TestUser) => request(ctx.app).post(`/offers/${offer.id}/counter`).set(bearer(user))
    .send({ expectedRevision: 1, clientId: randomUUID(), quantity: 1, safetyAcceptance: { confirmed: true, version: 1 },
      items: [{ collectionItemId: copy.id, quantity: 2 }] });
  await edit(owner).expect(403);
  await edit(proposer).expect(200);
  await change(owner, offer.id, 'ACCEPTED', 2).expect(409);
  await change(owner, offer.id, 'REJECTED', 2).expect(409);
  await change(proposer, offer.id, 'CANCELED', 2).expect(200);
  for (const data of [{ status: 'CLOSED' }, { status: 'PAUSED' }, { quantity: 2 }]) {
    await request(ctx.app).patch(`/listings/${id}`).set(bearer(owner)).send(data).expect(409);
  }
  await advance(id, 1);
  await closeExpiredAuctions(ctx.container.infra.prisma);
  expect(await ctx.container.infra.prisma.listing.findUnique({ where: { id } })).toMatchObject({ status: 'CLOSED' });
});

test('duas escolhas concorrentes criam uma única troca e a segunda confirmação encerra as demais ofertas', async () => {
  const { id, owner, item } = await openAuction();
  const a = await bid(id);
  const b = await bid(id);
  await request(ctx.app).get(`/offers/${a.offer.id}`).set(bearer(b.proposer)).expect(404);
  await advance(id, 1);
  await change(a.proposer, a.offer.id, 'CANCELED').expect(409);
  const results = await Promise.all([a, b].map((row) => change(owner, row.offer.id, 'ACCEPTED')));
  expect(results.map((result) => result.status).sort()).toEqual([200, 409]);
  const winner = results.find((result) => result.status === 200)!.body.data.offer;
  const db = ctx.container.infra.prisma;
  expect(await db.trade.count({ where: { offer: { listingId: id } } })).toBe(1);
  expect(await db.collectionItem.findUnique({ where: { id: item.id } })).toMatchObject({ reservedQuantity: 1 });
  await confirmTrade(ctx.app, winner.id === a.offer.id ? a.proposer : b.proposer, winner.tradeId);
  await confirmTrade(ctx.app, owner, winner.tradeId);
  expect(await db.listing.findUnique({ where: { id } })).toMatchObject({ status: 'CLOSED' });
  expect(await db.offer.count({ where: { listingId: id, status: 'CANCELED' } })).toBe(1);
});

test('vencimento sem escolha bloqueia antes da rotina e o encerramento é idempotente', async () => {
  const { id, owner } = await openAuction();
  const { offer } = await bid(id);
  const db = ctx.container.infra.prisma;
  await advance(id, 2);
  await change(owner, offer.id, 'ACCEPTED').expect(409);
  await request(ctx.app).get(`/listings/${id}`).expect(404);
  await Promise.all([closeExpiredAuctions(db), closeExpiredAuctions(db)]);
  expect(await db.listing.findUnique({ where: { id } })).toMatchObject({ status: 'CLOSED' });
  expect(await db.offer.findUnique({ where: { id: offer.id } })).toMatchObject({ status: 'CANCELED' });
});

test('desistência libera estoque e não reabre o leilão', async () => {
  const { id, owner, item } = await openAuction();
  const { offer, proposer } = await bid(id);
  await advance(id, 1);
  const selected = await change(owner, offer.id, 'ACCEPTED').expect(200);
  await request(ctx.app).post(`/trades/${selected.body.data.offer.tradeId}/cancel`).set(bearer(proposer)).expect(200);
  const db = ctx.container.infra.prisma;
  expect(await db.listing.findUnique({ where: { id } })).toMatchObject({ status: 'CLOSED' });
  expect(await db.collectionItem.findUnique({ where: { id: item.id } })).toMatchObject({ reservedQuantity: 0 });
});
