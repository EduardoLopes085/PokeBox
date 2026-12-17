import request from 'supertest';

import { bearer } from './support/flows.js';
import { loginSeedUser, registerUser, startTestApp, type TestApp, uniqueName } from './support/testApp.js';

let ctx: TestApp;

beforeAll(async () => {
  ctx = await startTestApp();
});

afterAll(() => ctx.close());

function newAccount() {
  const username = uniqueName('auth');
  return { username, name: 'Conta de Teste', city: 'Fortaleza', state: 'CE', email: `${username}@teste.dev`, password: 'senha-forte-123' };
}

describe('POST /auth/register', () => {
  test.each(['Sol7!mar', '8Q4m!6Tk2#93'])('cadastro e login com senha válida (%#)', async password => {
    const account = { ...newAccount(), password };
    await request(ctx.app).post('/auth/register').send(account).expect(201);
    await request(ctx.app).post('/auth/login').send({ email: account.email, password }).expect(200);
  });

  test('cria a conta e devolve o token, sem o hash da senha', async () => {
    const account = newAccount();

    const res = await request(ctx.app).post('/auth/register').send(account);

    expect(res.status).toBe(201);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user).toMatchObject({ username: account.username, email: account.email });
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|senha-forte-123/);
  });

  test('grava o perfil no cadastro e mantém os dados privados fora da coleção pública', async () => {
    const account = newAccount();
    const privateFields = {
      phone: '85912345678', cep: '60000000', street: 'Rua de Teste',
      number: '12', neighborhood: 'Centro', complement: 'Bloco A',
    };
    const res = await request(ctx.app).post('/auth/register')
      .send({ ...account, ...privateFields, city: ' Fortaleza ', state: 'ce', role: 'ADMIN' }).expect(201);
    const me = await request(ctx.app).get('/auth/me').set(bearer(res.body.data.token)).expect(200);
    expect(me.body.data.user).toMatchObject({ ...privateFields, city: 'Fortaleza', state: 'CE', role: 'USER' });

    const collection = await request(ctx.app).get(`/users/${account.username}/collection`).expect(200);
    expect(collection.body.data.user.username).toBe(account.username);
    for (const key of Object.keys(privateFields)) {
      expect(res.body.data.user).not.toHaveProperty(key);
      expect(collection.body.data.user).not.toHaveProperty(key);
    }
  });

  test('localização ou contato inválido não cria conta parcial', async () => {
    const account = newAccount();
    const res = await request(ctx.app).post('/auth/register')
      .send({ ...account, city: ' ', state: 'ZZ', phone: '1', cep: '123' }).expect(400);
    expect(res.body.details.map((item: { field: string }) => item.field))
      .toEqual(expect.arrayContaining(['city', 'state', 'phone', 'cep']));
    await request(ctx.app).post('/auth/register').send(account).expect(201);
  });

  test('e-mail repetido → 409', async () => {
    const account = newAccount();
    await request(ctx.app).post('/auth/register').send(account).expect(201);

    const res = await request(ctx.app)
      .post('/auth/register')
      .send({ ...account, username: uniqueName('auth') });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('username repetido → 409', async () => {
    const res = await request(ctx.app)
      .post('/auth/register')
      .send({ ...newAccount(), username: 'ash' });

    expect(res.status).toBe(409);
  });

  test.each(['Sol7!ma', '12345678', 'abcabcabcabcabc', 'á'.repeat(36) + '!'])('senha inválida → 400 com details (%#)', async password => {
    const res = await request(ctx.app)
      .post('/auth/register')
      .send({ ...newAccount(), password });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.details).toEqual(expect.arrayContaining([expect.objectContaining({ field: 'password' })]));
  });
});

describe('POST /auth/login', () => {
  test('login certo devolve o token', async () => {
    const user = await registerUser(ctx.app);

    const res = await request(ctx.app).post('/auth/login').send({ email: user.email, password: user.password });

    expect(res.status).toBe(200);
    expect(res.body.data.token).toEqual(expect.any(String));
  });

  test('senha errada → 401', async () => {
    const user = await registerUser(ctx.app);

    const res = await request(ctx.app).post('/auth/login').send({ email: user.email, password: 'senha-errada-1' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('e-mail que não existe → 401', async () => {
    const res = await request(ctx.app)
      .post('/auth/login')
      .send({ email: `${uniqueName('x')}@teste.dev`, password: 'qualquer-coisa' });

    expect(res.status).toBe(401);
  });
});

describe('rotas protegidas', () => {
  test('sem token → 401', async () => {
    const res = await request(ctx.app).get('/auth/me');

    expect(res.status).toBe(401);
  });

  test('token inválido → 401', async () => {
    const res = await request(ctx.app).get('/auth/me').set(bearer('nao-e-um-jwt'));

    expect(res.status).toBe(401);
  });

  test('GET /auth/admin-check: usuário comum → 403, admin → 200', async () => {
    const user = await registerUser(ctx.app);
    const adminToken = await loginSeedUser(ctx.app, 'admin');

    await request(ctx.app).get('/auth/admin-check').set(bearer(user)).expect(403);
    await request(ctx.app).get('/auth/admin-check').set(bearer(adminToken)).expect(200);
  });
});

describe('limite de tentativas', () => {
  let limited: TestApp;

  beforeAll(async () => {
    limited = await startTestApp({ AUTH_RATE_LIMIT: '2' });
  });

  afterAll(() => limited.close());

  test('depois do limite de senhas erradas, 429 com Retry-After; outro e-mail entra', async () => {
    const user = await registerUser(limited.app);
    const other = await registerUser(limited.app);
    const wrong = { email: user.email, password: 'senha-errada-1' };

    await request(limited.app).post('/auth/login').send(wrong).expect(401);
    await request(limited.app).post('/auth/login').send(wrong).expect(401);
    const blocked = await request(limited.app).post('/auth/login').send(wrong);

    expect(blocked.status).toBe(429);
    expect(blocked.headers['retry-after']).toBeDefined();
    await request(limited.app).post('/auth/login').send({ email: other.email, password: other.password }).expect(200);
  });
});
