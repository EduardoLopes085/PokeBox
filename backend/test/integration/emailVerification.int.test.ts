import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { registerUser, startTestApp, type TestApp } from './support/testApp.js';

const messages: string[] = [];
let unavailable = false;
const inbox = createServer((req, res) => {
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', () => {
    if (req.url !== '/api/v1/send' || unavailable) return res.writeHead(503).end();
    messages.push(JSON.parse(body).Text);
    res.writeHead(200).end();
  });
});
let ctx: TestApp;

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

const token = () => messages.at(-1)!.split('#')[1].split('\n')[0];
const confirm = (value: string) => request(ctx.app).post('/auth/verify-email').send({ token: value });
const resend = (jwt: string) => request(ctx.app).post('/auth/resend-verification').set('Authorization', 'Bearer ' + jwt);
const old = new Date(0);

test('entrega local, hash no banco e confirmação única mesmo em duas abas', async () => {
  const user = await registerUser(ctx.app);
  const db = ctx.container.infra.prisma;
  expect(messages.at(-1)).toContain('http://localhost:5173/confirmar-email#');
  const where = { userId: user.id };
  const saved = await db.emailVerification.findUniqueOrThrow({ where });
  expect(saved.tokenHash).toBe(createHash('sha256').update(token()).digest('hex'));
  expect(saved.expiresAt.getTime() - saved.createdAt.getTime()).toBe(86400000);
  const results = await Promise.all([confirm(token()), confirm(token())]);
  expect(results.map(result => result.status).sort()).toEqual([200, 400]);
  expect(await db.emailVerification.count({ where })).toBe(0);
  expect(await db.user.findUnique({ where: { id: user.id } })).toMatchObject({ emailVerified: true, accountStatus: 'ACTIVE' });
  await resend(user.token).expect(409);
});

test('reenvio exige sessão, respeita o intervalo e substitui o link anterior', async () => {
  const user = await registerUser(ctx.app);
  const first = token();
  await request(ctx.app).post('/auth/resend-verification').expect(401);
  await resend(user.token).expect(429);
  await ctx.container.infra.prisma.emailVerification.update({ where: { userId: user.id }, data: { createdAt: old } });
  const results = await Promise.all([resend(user.token), resend(user.token)]);
  expect(results.map(result => result.status).sort()).toEqual([200, 429]);
  await confirm(first).expect(400);
  await confirm(token()).expect(200);
});

test('link expirado ou de conta suspensa não ativa o cadastro', async () => {
  const db = ctx.container.infra.prisma;
  const user = await registerUser(ctx.app);
  await db.emailVerification.update({ where: { userId: user.id }, data: { expiresAt: old } });
  await confirm(token()).expect(400);
  const other = await registerUser(ctx.app);
  await db.user.update({ where: { id: other.id }, data: { accountStatus: 'SUSPENDED' } });
  await confirm(token()).expect(400);
  expect(await db.user.count({ where: { id: { in: [user.id, other.id] }, emailVerified: true } })).toBe(0);
});

test('indisponibilidade preserva a conta e permite uma nova tentativa', async () => {
  unavailable = true;
  const user = await registerUser(ctx.app);
  unavailable = false;
  await resend(user.token).expect(200);
  await confirm(token()).expect(200);
});
