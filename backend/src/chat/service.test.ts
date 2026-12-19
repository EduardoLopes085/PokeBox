import { randomUUID } from 'node:crypto';
import { archiveAt, containsProfanity, sendSchema } from './service.js';

test('filtra palavras inteiras com acentuação e ignora coincidências parciais', () => {
  expect(containsProfanity('Porrá!')).toBe(true);
  expect(containsProfanity('p\u200buta')).toBe(true);
  expect(containsProfanity('Disputa, computador, cuidado e curadoria.')).toBe(false);
});

test('o chat admite apenas texto limitado e um identificador de envio', () => {
  const clientId = randomUUID();
  for (const text of ['', ' ', '\u200b', 'x'.repeat(1001), '\0']) {
    expect(sendSchema.safeParse({ text, clientId }).success).toBe(false);
  }
  expect(sendSchema.safeParse({ text: 'Olá', clientId, system: true }).success).toBe(false);
  expect(sendSchema.parse({ text: ' Olá 😄 ', clientId }).text).toBe('Olá 😄');
});

test('o arquivamento conta a partir da conclusão, e recusas encerram a conversa', () => {
  const completedAt = new Date('2026-12-17T23:30Z');
  expect(archiveAt({ status: 'ACCEPTED', trade: { status: 'ACCEPTED', completedAt } }))
    .toEqual(new Date('2026-12-18T02:30Z'));
  expect(archiveAt({ status: 'REJECTED', trade: null })).toEqual(new Date(0));
  expect(archiveAt({ status: 'PROPOSED', trade: null })).toBeNull();
});
