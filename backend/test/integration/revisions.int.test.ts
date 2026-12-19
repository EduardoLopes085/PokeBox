import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { addItem, bearer, confirmTrade, createListing, makeOffer, PROFESSOR_OAK } from './support/flows.js';
import { registerUser, startTestApp, type TestApp, type TestUser } from './support/testApp.js';

let ctx: TestApp;
beforeAll(async () => { ctx = await startTestApp(); });
afterAll(() => ctx.close());

async function setup() {
  const { app } = ctx;
  const owner = await registerUser(app);
  const proposer = await registerUser(app);
  const listing = await createListing(app, owner, (await addItem(app, owner)).id);
  const copy = await addItem(app, proposer, { cardId: PROFESSOR_OAK, finish: 'NORMAL', quantity: 3 });
  const offer = await makeOffer(app, proposer, listing.id, [{ collectionItemId: copy.id, quantity: 2 }]);
  const change = {
    quantity: 1, expectedRevision: 1, clientId: randomUUID(), safetyAcceptance: { confirmed: true, version: 1 },
    items: [{ collectionItemId: copy.id, quantity: 1 }],
  };
  const path = '/offers/' + offer.id;
  const counter = (actor: TestUser, input: object = change) =>
    request(app).post(path + '/counter').set(bearer(actor)).send(input);
  const accept = (actor: TestUser, expectedRevision?: number) =>
    request(app).patch(path + '/status').set(bearer(actor)).send({ status: 'ACCEPTED', expectedRevision });
  const revisions = (actor: TestUser) => request(app).get(path + '/revisions').set(bearer(actor));
  return { owner, proposer, offer, change, path, copy, counter, accept, revisions };
}

test('duplo envio, aceite desatualizado e decisão concorrente não duplicam reservas nem aceites', async () => {
  const { owner, proposer, offer, change, counter, accept, copy, revisions } = await setup();
  const db = ctx.container.infra.prisma;
  const summary = async (actor: TestUser) =>
    (await request(ctx.app).get('/offers/me/summary').set(bearer(actor)).expect(200)).body.data;
  expect((await summary(owner)).offers).toEqual({ received: 1, sent: 0 });
  await counter(proposer).expect(403);
  await counter(owner, { ...change, safetyAcceptance: undefined }).expect(400);
  const replies = await Promise.all([counter(owner), counter(owner)]);
  for (const reply of replies) {
    expect(reply.status).toBe(200);
    expect(reply.body.data.offer).toMatchObject({ revision: 2, authorSide: 'OWNER' });
  }
  await counter(owner, { ...change, message: 'outra' }).expect(409);
  expect((await summary(owner)).offers.received).toBe(0);
  expect((await summary(proposer)).offers.sent).toBe(1);
  await accept(owner, 1).expect(409);
  await accept(owner, 2).expect(403);
  await accept(proposer).expect(409);
  const accepted = await Promise.all([accept(proposer, 2), accept(proposer, 2)]);
  expect(accepted.map(res => res.status).sort()).toEqual([200, 409]);
  const tradeId = accepted.find(res => res.status === 200)!.body.data.offer.tradeId;
  expect(await db.trade.count({ where: { offerId: offer.id } })).toBe(1);
  expect(await db.safetyAcceptance.count({ where: { offerId: offer.id } })).toBe(2);
  const item = () => db.collectionItem.findUniqueOrThrow({ where: { id: copy.id } });
  expect((await item()).reservedQuantity).toBe(1);
  await confirmTrade(ctx.app, proposer, tradeId);
  expect((await summary(owner)).trades.received).toBe(1);
  expect((await summary(proposer)).trades.sent).toBe(0);
  await request(ctx.app).post('/trades/' + tradeId + '/reject').set(bearer(owner)).expect(409);
  await request(ctx.app).post('/trades/' + tradeId + '/cancel').set(bearer(proposer)).expect(409);
  expect((await item()).reservedQuantity).toBe(1);
  await confirmTrade(ctx.app, owner, tradeId);
  expect(await item()).toMatchObject({ quantity: 2, reservedQuantity: 0 });
  const history = await revisions(owner).expect(200);
  expect(history.body.data.revisions).toMatchObject([
    { revision: 1, authorSide: 'PROPOSER', items: [{ quantity: 2 }] },
    { revision: 2, authorSide: 'OWNER', items: [{ quantity: 1 }] },
  ]);
});

test('troca de carta só com cópia anunciada ou oferecida e histórico privado', async () => {
  const { owner, proposer, path, change, accept, counter, revisions } = await setup();
  const third = await registerUser(ctx.app);
  const copy = await addItem(ctx.app, proposer, { finish: 'HOLO', isPublic: false });
  const requestCopy = { ...change, items: [{ collectionItemId: copy.id, quantity: 1 }] };
  await revisions(third).expect(404);
  await accept(third, 1).expect(404);
  await counter(third).expect(404);
  await counter(owner, requestCopy).expect(422);
  const alternatives = (actor: TestUser) => request(ctx.app).get(path + '/alternatives').set(bearer(actor));
  await alternatives(third).expect(404);
  expect((await alternatives(owner)).body.data.listings).toHaveLength(0);
  await createListing(ctx.app, proposer, copy.id);
  expect((await alternatives(owner)).body.data.listings).toHaveLength(1);
  await counter(owner, requestCopy).expect(200);
  await counter(proposer, { ...change, expectedRevision: 2, clientId: randomUUID() }).expect(200);
  await accept(proposer, 3).expect(403);
  await accept(owner, 3).expect(200);
  const result = await revisions(proposer).expect(200);
  expect(result.body.data.revisions).toHaveLength(3);
  expect(result.text).not.toMatch(/email|reservedQuantity|requestHash|clientId|password/);
});

test('aceitar e contrapropor simultaneamente permite uma única decisão', async () => {
  const { owner, offer, accept, counter } = await setup();
  const replies = await Promise.all([accept(owner, 1), counter(owner)]);
  expect(replies.map(res => res.status).sort()).toEqual([200, 409]);
  const db = ctx.container.infra.prisma;
  const where = { offerId: offer.id };
  expect(await db.trade.count({ where }) + await db.offerRevision.count({ where })).toBe(2);
});

test('bloqueio impede nova contraproposta e aceite sem impedir retirada', async () => {
  const { owner, proposer, path, counter, accept } = await setup();
  await ctx.container.infra.prisma.userBlock.create({ data: { blockerId: proposer.id, blockedId: owner.id } });
  await counter(owner).expect(403);
  await accept(owner, 1).expect(403);
  await request(ctx.app).patch(path + '/status').set(bearer(proposer)).send({ status: 'CANCELED' }).expect(200);
});
