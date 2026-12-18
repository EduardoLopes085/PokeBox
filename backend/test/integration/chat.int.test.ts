import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';

import { requireVerifiedChat } from '../../src/chat/service.js';
import { attachChat } from '../../src/chat/socket.js';
import { acceptedOffer, bearer } from './support/flows.js';
import { registerUser, startTestApp, type TestApp, type TestUser } from './support/testApp.js';

const origin = 'http://localhost:5173';
const consent = { safetyAcceptance: { confirmed: true, version: 1 } };
let ctx: TestApp;
let chat: ReturnType<typeof attachChat>;
let url: string;
const clients: Socket[] = [];

beforeAll(async () => {
  ctx = await startTestApp({ CORS_ORIGIN: origin });
  const server = ctx.app.listen(0, '127.0.0.1');
  chat = attachChat(server, ctx.container.infra);
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
});

afterEach(() => {
  for (const client of clients.splice(0)) client.disconnect();
});

afterAll(async () => {
  await chat.close();
  await ctx.close();
});

function connect(user: TestUser, offerId: string, from = origin) {
  const socket = io(url, {
    forceNew: true, reconnection: false, timeout: 3000,
    transports: ['websocket'], auth: { offerId, token: user.token },
    extraHeaders: { Origin: from },
  });
  clients.push(socket);
  return new Promise<Socket>((resolve, reject) => {
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', reject);
  });
}

async function setup() {
  const owner = await registerUser(ctx.app);
  const proposer = await registerUser(ctx.app);
  const { offer, tradeId } = await acceptedOffer(ctx.app, owner, proposer);
  const path = '/chat/' + offer.id;
  const accept = (user: TestUser) => request(ctx.app).post(path + '/accept').set(bearer(user));
  return { owner, proposer, offer, tradeId, path, accept };
}

test('produção exige e-mail verificado antes de liberar o chat', async () => {
  const user = await registerUser(ctx.app);
  const db = ctx.container.infra.prisma;
  await db.user.update({ where: { id: user.id }, data: { emailVerified: false } });
  await expect(requireVerifiedChat(db, user.id, 'production')).rejects.toMatchObject({ statusCode: 403 });
  await db.user.update({ where: { id: user.id }, data: { emailVerified: true } });
  await expect(requireVerifiedChat(db, user.id, 'production')).resolves.toBeUndefined();
});

test('o aviso da proposta não substitui o aceite da conversa e terceiros não acessam o chat', async () => {
  const { owner, proposer, offer, path, accept } = await setup();
  const outsider = await registerUser(ctx.app);
  await request(ctx.app).get(path).expect(401);
  await request(ctx.app).get(path).set(bearer(outsider)).expect(404);
  await accept(outsider).send(consent).expect(404);
  await accept(owner).send({ safetyAcceptance: { confirmed: true, version: 0 } }).expect(400);
  await accept(owner).send({ safetyAcceptance: { confirmed: false, version: 1 } }).expect(400);
  await expect(connect(proposer, offer.id)).rejects.toThrow();
  await accept(owner).send(consent).expect(200);
  await accept(owner).send(consent).expect(200);
  await expect(connect(owner, offer.id, 'https://outro.exemplo')).rejects.toThrow();
  await expect(connect(outsider, offer.id)).rejects.toThrow();
  const response = await request(ctx.app).get(path).set(bearer(proposer)).expect(200);
  expect(response.body.data).toEqual({ accepted: false });
  expect(await ctx.container.infra.prisma.safetyAcceptance.count({
    where: { offerId: offer.id, context: 'CHAT' },
  })).toBe(1);
});

test('duas sessões recebem eventos, deduplicam envios, marcam leitura e respeitam bloqueios e revogação', async () => {
  const { owner, proposer, offer, path, accept } = await setup();
  await accept(owner).send(consent).expect(200);
  await accept(proposer).send(consent).expect(200);
  const sender = await connect(proposer, offer.id);
  const receiver = await connect(owner, offer.id);
  const payload = { clientId: randomUUID(), text: 'Que tal sábado às 10h?' };
  const post = (data: object) => sender.timeout(3000).emitWithAck('send', data);

  expect(await post({ ...payload, senderId: owner.id })).toMatchObject({ ok: false });
  expect(await post({ ...payload, text: 'PÓRRA' })).toMatchObject({ ok: false });
  const changed = new Promise<void>(resolve => receiver.once('changed', () => resolve()));
  const sent = await Promise.all([post(payload), post(payload)]);
  await changed;
  expect(sent[0]).toEqual({ ok: true, id: expect.any(String) });
  expect(sent[1]).toEqual(sent[0]);
  expect(await post({ ...payload, text: 'outro texto' })).toMatchObject({ ok: false });
  const history = await request(ctx.app).get(path).set(bearer(owner)).expect(200);
  expect(history.body.data.messages).toEqual([expect.objectContaining({ mine: false, text: payload.text })]);
  const unread = () => request(ctx.app).get('/chat/unread').set(bearer(owner));
  expect((await unread()).body.data.byOffer[offer.id]).toBe(1);
  expect(await receiver.timeout(3000).emitWithAck('read', sent[0].id)).toEqual({ ok: true });
  expect((await unread()).body.data.total).toBe(0);

  await request(ctx.app).post(path + '/block').set(bearer(owner)).send({ blocked: true }).expect(200);
  expect(await post({ ...payload, clientId: randomUUID() })).toMatchObject({ ok: false });
  const report = () => request(ctx.app).post(path + '/report').set(bearer(owner)).send({ reason: 'ABUSE' });
  await report().expect(200);
  await report().expect(200);
  expect(await ctx.container.infra.prisma.chatReport.count({ where: { offerId: offer.id } })).toBe(1);

  await ctx.container.infra.prisma.user.update({ where: { id: proposer.id }, data: { tokenVersion: { increment: 1 } } });
  const disconnected = new Promise<void>(resolve => sender.once('disconnect', () => resolve()));
  sender.emit('typing');
  await disconnected;
  await expect(connect(proposer, offer.id)).rejects.toThrow();
});

test('arquivamento em três horas mantém histórico e impede envio em socket já conectado', async () => {
  const { owner, offer, tradeId, path, accept } = await setup();
  await accept(owner).send(consent).expect(200);
  const sender = await connect(owner, offer.id);
  const post = () => sender.timeout(3000).emitWithAck('send', { text: 'Obrigado!', clientId: randomUUID() });
  const complete = (hours: number) => {
    const completedAt = new Date(Date.now() - hours * 3600000);
    return ctx.container.infra.prisma.trade.update({
      where: { id: tradeId }, data: { status: 'ACCEPTED', completedAt, proposerConfirmedAt: completedAt, recipientConfirmedAt: completedAt },
    });
  };
  await complete(2);
  expect(await post()).toMatchObject({ ok: true });
  await complete(3);
  expect(await post()).toMatchObject({ ok: false });
  const history = await request(ctx.app).get(path).set(bearer(owner)).expect(200);
  expect(history.body.data.archived).toBe(true);
  expect(history.body.data.messages).toHaveLength(1);
});
