import { registerSchema, loginSchema, forgotPasswordSchema } from './auth.schema.js';

const payloadValido = {
  username: 'paahdiego',
  name: 'Patrick Silva',
  city: 'Fortaleza', state: 'CE',
  email: 'patrick@teste.com',
  password: 'aquarela na serra',
};

it.each([registerSchema, loginSchema, forgotPasswordSchema])('usa o mesmo limite de e-mail', schema => {
  const email = 'A'.repeat(58) + '@' + ('b'.repeat(63) + '.').repeat(3) + 'com';
  expect(email).toHaveLength(254);
  expect(schema.parse({ ...payloadValido, email: ' ' + email + ' ' }).email).toBe(email.toLowerCase());
  expect(schema.safeParse({ ...payloadValido, email: 'a' + email }).success).toBe(false);
});

describe('registerSchema', () => {
  it('aceita um payload valido', () => {
    expect(() => registerSchema.parse(payloadValido)).not.toThrow();
  });

  it.each([{ city: undefined }, { state: undefined }, { city: '123' }, { state: 'ZZ' }, { cep: '1' }, { phone: '12' }])(
    'recusa perfil inválido %j', (campos) => {
      expect(registerSchema.safeParse({ ...payloadValido, ...campos }).success).toBe(false);
    },
  );

  it('normaliza o email para minusculas', () => {
    const resultado = registerSchema.parse({ ...payloadValido, email: 'PATRICK@TESTE.COM' });

    expect(resultado.email).toBe('patrick@teste.com');
  });

  it.each([
    ['curto demais', 'ab'],
    ['com maiuscula', 'PaahDiego'],
    ['com traco', 'paah-diego'],
    ['com espaco', 'paah diego'],
    ['com acento', 'paahdiegô'],
    ['longo demais', 'a'.repeat(21)],
  ])('rejeita username %s', (_descricao, username) => {
    expect(() => registerSchema.parse({ ...payloadValido, username })).toThrow();
  });

  it.each([
    ['sem arroba', 'patrick.teste.com'],
    ['sem dominio', 'patrick@'],
    ['vazio', ''],
  ])('rejeita email %s', (_descricao, email) => {
    expect(() => registerSchema.parse({ ...payloadValido, email })).toThrow();
  });

  it('rejeita senha com menos de 8 caracteres', () => {
    expect(() => registerSchema.parse({ ...payloadValido, password: '1234567' })).toThrow();
  });

  it('rejeita senha acima de 72 caracteres, limite do bcrypt', () => {
    expect(() => registerSchema.parse({ ...payloadValido, password: 'a'.repeat(73) })).toThrow();
  });

  it.each(['12345678', '123456789012345', 'abcabcabcabcabc', 'password1234567', 'PATRICK@TESTE.COM',
    ' '.repeat(15), 'á'.repeat(35) + 'abc', 'colecionador_01'])('recusa senha previsível ou inválida %s', password => {
    expect(registerSchema.safeParse({ ...payloadValido, username: 'colecionador_01', password }).success).toBe(false);
  });

  it.each(['Sol7!mar', '8Q4m!6Tk2#93', 'vento sobre mar', 'á'.repeat(35) + 'ab', 'um lindo jardim 🌻'])('preserva a senha válida %s', password => {
    expect(registerSchema.parse({ ...payloadValido, password }).password).toBe(password);
  });

  it('rejeita nome formado so por espacos', () => {
    expect(() => registerSchema.parse({ ...payloadValido, name: '   ' })).toThrow();
  });

  it('reporta todos os campos invalidos de uma vez', () => {
    const resultado = registerSchema.safeParse({
      city: 'Fortaleza', state: 'CE',
      username: 'AB',
      name: 'x',
      email: 'nao-eh-email',
      password: '123',
    });

    const camposComErro = (resultado.error?.issues ?? []).map((issue) => issue.path[0]);

    expect(resultado.success).toBe(false);
    expect(camposComErro).toEqual(
      expect.arrayContaining(['username', 'name', 'email', 'password']),
    );
  });
});

describe('loginSchema', () => {
  it('aceita email e senha', () => {
    expect(() =>
      loginSchema.parse({ email: 'patrick@teste.com', password: 'aquarela na serra' }),
    ).not.toThrow();
  });

  it('nao aplica as regras de forca do cadastro na senha', () => {
    expect(() => loginSchema.parse({ email: 'patrick@teste.com', password: 'x' })).not.toThrow();
  });

  it('rejeita senha vazia', () => {
    expect(() => loginSchema.parse({ email: 'patrick@teste.com', password: '' })).toThrow();
  });
});
