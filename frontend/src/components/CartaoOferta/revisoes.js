import { CONDICOES, variante } from "../../utils/rotulos";

export function descricao(item) {
  const { setName, number } = item.card;
  return [setName, number && `#${number}`, variante(item), CONDICOES[item.condition]].filter(Boolean).join(" · ");
}

export function lados(versao, anunciante) {
  const anunciada = [{ ...versao.listing.item, card: versao.listing.card, quantity: versao.quantity }];
  return anunciante ? [anunciada, versao.items] : [versao.items, anunciada];
}

function chave(item) {
  return JSON.stringify([item.collectionItemId ?? item.id, item.card.id, item.condition, item.finish, item.firstEdition]);
}

function compararCartas(antes, depois, lado) {
  const anteriores = new Map(antes.map((item) => [chave(item), item]));
  const mudancas = [];
  for (const item of depois) {
    const id = chave(item);
    const anterior = anteriores.get(id);
    if (anterior?.quantity !== item.quantity) {
      mudancas.push({ lado, item, de: anterior?.quantity ?? 0, para: item.quantity });
    }
    anteriores.delete(id);
  }
  for (const item of anteriores.values()) mudancas.push({ lado, item, de: item.quantity, para: 0 });
  return mudancas;
}

export function diferencas(anterior, atual, anunciante) {
  const [dava, recebia] = anterior ? lados(anterior, anunciante) : [[], []];
  const [dou, recebo] = lados(atual, anunciante);
  return [...compararCartas(dava, dou, "Você dá"), ...compararCartas(recebia, recebo, "Você recebe")];
}
