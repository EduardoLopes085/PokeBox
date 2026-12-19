import { useSyncExternalStore } from "react";

// Um único relógio para a vitrine inteira. Sem polling da API a cada segundo.
const ouvintes = new Set();
let timer;
function atualizar() {
  for (const ouvir of ouvintes) ouvir();
}

function assinar(ouvir) {
  ouvintes.add(ouvir);
  if (ouvintes.size === 1) {
    timer = setInterval(atualizar, 1000);
    document.addEventListener("visibilitychange", atualizar);
  }
  return () => {
    ouvintes.delete(ouvir);
    if (ouvintes.size === 0) {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", atualizar);
    }
  };
}

function semRelogio() {
  return () => {};
}

export function faseLeilao(anuncio, agora) {
  if (!anuncio?.auctionEndsAt) return null;
  if (anuncio.status === "IN_TRADE") return "emTroca";
  if (anuncio.status !== "ACTIVE") return "encerrado";
  if (agora < Date.parse(anuncio.auctionEndsAt)) return "aberto";
  if (anuncio.auctionBidCount !== 0 && agora < Date.parse(anuncio.auctionDecisionEndsAt)) return "escolha";
  return "encerrado";
}

export function useFaseLeilao(anuncio) {
  const ativo = anuncio?.auctionEndsAt && anuncio.status === "ACTIVE";
  return useSyncExternalStore(ativo ? assinar : semRelogio, () => faseLeilao(anuncio, Date.now()));
}

export function useSegundosRestantes(prazo) {
  return useSyncExternalStore(prazo ? assinar : semRelogio, () =>
    prazo ? Math.max(0, Math.ceil((Date.parse(prazo) - Date.now()) / 1000)) : 0,
  );
}
