import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { setTimeout as wait } from 'node:timers/promises';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { PasswordService } from '../../src/services/PasswordService.js';
import { BcryptPasswordHasher } from '../../src/security/PasswordHasher.js';
import { registerUser, startTestApp, type TestApp } from './support/testApp.js';

let ctx: TestApp;
const messages: string[] = [];
const inbox = createServer((req, res) => {
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', () => {
    messages.push(JSON.parse(body).Text);
    res.writeHead(200).end();
  });
});

beforeAll(async () => {
  await new Promise<void>(resolve => inbox.listen(0, '127.0.0.1', resolve));
  ctx = await startTestApp({
    MAILPIT_URL: 'http://127.0.0.1:' + (inbox.address() as AddressInfo).port,
    LOCAL_APP_URL: 'http://localhost:5173',
  });
});

afterAll(async () => {
  inbox.close();
  await ctx.close();
});

const password = 'um novo dragão azul!';
const forgot = (email: string) => request(ctx.app).post('/auth/forgot-password').send({ email });
const reset = (token: string, newPassword = password) => request(ctx.app).post('/auth/reset-password').send({ token, newPassword });
const change = (jwt: string, currentPassword: string, newPassword = password) =>
  request(ctx.app).patch('/auth/change-password').set('Authorization', 'Bearer ' + jwt).send({ currentPassword, newPassword });
const me = (jwt: string) => request(ctx.app).get('/auth/me').set('Authorization', 'Bearer ' + jwt);
const login = (email: string, value: string) => request(ctx.app).post('/auth/login').send({ email, password: value });

async function getLink(email: string) {
  const index = messages.length;
  const response = await forgot(email).expect(202);
  for (let i = 0; i < 100 && messages.length === index; i++) await wait(25);
  expect(messages[index]).toContain('/redefinir-senha#');
  const token = messages[index].split('#')[1].split('\n')[0];
  const tokenHash = createHash('sha256').update(token).digest('hex');
  // Mailpit can receive the message just before the API promotes the pending hash.
  for (let i = 0; i < 100; i++) {
    if (await ctx.container.infra.prisma.passwordReset.count({ where: { tokenHash } })) {
      return { token, body: response.body };
    }
    await wait(25);
  }
  throw new Error('Link não ativado');
}

test('resposta genérica, hash no banco, uso único concorrente e revogação de todas as sessões', async () => {
  const user = await registerUser(ctx.app);
  const second = await login(user.email, user.password).expect(200);
  const unknown = await forgot('desconhecido@example.test').expect(202);
  const { token, body } = await getLink(user.email.toUpperCase());
  expect(body).toEqual(unknown.body);
  const db = ctx.container.infra.prisma;
  const where = { userId: user.id };
  const row = await db.passwordReset.findUniqueOrThrow({ where });
  expect(row.tokenHash).toBe(createHash('sha256').update(token).digest('hex'));
  expect(row.expiresAt!.getTime() - Date.now()).toBeLessThanOrEqual(900000);
  await reset(token, '12345678').expect(422);
  await reset(token, user.password).expect(422);
  await me(user.token).expect(200);
  const responses = await Promise.all([reset(token), reset(token)]);
  expect(responses.map(r => r.status).sort()).toEqual([200, 400]);
  expect(messages.at(-1)).toContain('senha do PokeBox foi alterada');
  expect(await db.passwordReset.count({ where })).toBe(0);
  await me(user.token).expect(401);
  await me(second.body.data.token).expect(401);
  await login(user.email, user.password).expect(401);
  const fresh = await login(user.email, password).expect(200);
  expect(fresh.body.data.user).not.toHaveProperty('tokenVersion');
  await me(fresh.body.data.token).expect(200);
});

test('recusa verificação, reenvio anterior, expiração e conta suspensa', async () => {
  const user = await registerUser(ctx.app);
  const verification = messages.at(-1)!.split('#')[1].split('\n')[0];
  await reset(verification).expect(400);
  const first = await getLink(user.email);
  const second = await getLink(user.email);
  await reset(first.token).expect(400);
  const db = ctx.container.infra.prisma;
  await db.passwordReset.update({ where: { userId: user.id }, data: { expiresAt: new Date(0) } });
  await reset(second.token).expect(400);
  const third = await getLink(user.email);
  await db.user.update({ where: { id: user.id }, data: { accountStatus: 'SUSPENDED' } });
  await reset(third.token).expect(400);
});

test('alteração pelo perfil exige senha atual e invalida o link pendente e a sessão', async () => {
  const user = await registerUser(ctx.app);
  const link = await getLink(user.email);
  await request(ctx.app).patch('/auth/change-password').send({}).expect(401);
  await change(user.token, 'outra senha').expect(403);
  await change(user.token, user.password, user.password).expect(422);
  await change(user.token, user.password).expect(200);
  await reset(link.token).expect(400);
  await me(user.token).expect(401);
  await login(user.email, password).expect(200);
});

test('limita por endereço mesmo sem cadastro', async () => {
  for (let i = 0; i < 5; i++) await forgot('teste-limite@example.test').expect(202);
  await forgot('TESTE-LIMITE@example.test').expect(429);
});

function service(sendReset: (email: string, token: string) => Promise<void>) {
  const { prisma, logger } = ctx.container.infra;
  return new PasswordService(prisma, new BcryptPasswordHasher(4), {
    sendReset, sendVerification: async () => {},
    sendPasswordChanged: async () => { throw new Error('Aviso indisponível'); },
  }, logger);
}

test('reenvio falho preserva link e prazo. Falha no aviso não desfaz a troca', async () => {
  const user = await registerUser(ctx.app);
  const { token } = await getLink(user.email);
  const where = { userId: user.id };
  const table = ctx.container.infra.prisma.passwordReset;
  const before = await table.findUniqueOrThrow({ where });
  const passwords = service(async () => { throw new Error('Offline'); });
  await expect(passwords.request(user.email)).rejects.toThrow('Offline');
  expect(await table.findUnique({ where })).toEqual(before);
  const legacy = jwt.sign({ sub: user.id }, ctx.container.infra.env.JWT_SECRET);
  await me(legacy).expect(200);
  await passwords.reset(token, password);
  await me(legacy).expect(401);
  await login(user.email, password).expect(200);
});

function delayDelivery(email: string) {
  let release!: () => void;
  let received!: (token: string) => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const token = new Promise<string>(resolve => { received = resolve; });
  const delivery = service(async (_, value) => { received(value); await gate; }).request(email);
  return { token, release, delivery };
}

test('entrega atrasada não substitui o link mais recente', async () => {
  const user = await registerUser(ctx.app);
  const first = delayDelivery(user.email);
  const old = await first.token;
  const latest = await getLink(user.email);
  first.release();
  await first.delivery;
  await reset(old).expect(400);
  await reset(latest.token).expect(200);
});

test('troca pelo perfil invalida também um envio em andamento', async () => {
  const user = await registerUser(ctx.app);
  const pending = delayDelivery(user.email);
  const token = await pending.token;
  await change(user.token, user.password).expect(200);
  pending.release();
  await pending.delivery;
  await reset(token).expect(400);
  expect(await ctx.container.infra.prisma.passwordReset.count({ where: { userId: user.id } })).toBe(0);
});

test('troca pelo perfil e redefinição concorrentes só gravam uma senha', async () => {
  const user = await registerUser(ctx.app);
  const link = await getLink(user.email);
  const other = 'outra frase de teste';
  const [a, b] = await Promise.all([change(user.token, user.password, other), reset(link.token)]);
  expect([a.status, b.status].filter(s => s === 200)).toHaveLength(1);
  if (a.status === 200) expect(b.status).toBe(400);
  else expect([401, 403, 409]).toContain(a.status);
  await login(user.email, a.status === 200 ? other : password).expect(200);
  await me(user.token).expect(401);
});
