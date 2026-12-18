import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { http } from "../api/http";
import { useSession } from "../auth/useSession";
import { useCarregar } from "./useCarregar";

const EVENTO_PENDENCIAS = "pendencias:mudou";
const SEM_PENDENCIAS = { ofertas: 0, trocas: 0, abaTrocas: "recebidas" };
const INTERVALO_MINIMO_MS = 60 * 1000;

export function avisarQuePendenciasMudaram() {
  window.dispatchEvent(new Event(EVENTO_PENDENCIAS));
}

async function contar() {
  const { data: { offers, trades } } = await http.get("/offers/me/summary", { timeout: 15000 });
  return {
    ofertas: offers.received + offers.sent,
    ...(offers.sent && !offers.received ? { abaOfertas: "enviadas" } : {}),
    trocas: trades.received + trades.sent,
    abaTrocas: trades.sent && !trades.received ? "enviadas" : "recebidas",
  };
}

export function usePendencias() {
  const session = useSession();
  const { pathname } = useLocation();
  const ultimaContagem = useRef(0);
  const { dados, recarregar, carregando, recarregando, erro } = useCarregar(() => {
    ultimaContagem.current = Date.now();
    return session ? contar() : Promise.resolve(null);
  }, session ? session.user?.username ?? "logado" : "", { descartarDadosAntigosEmErro: true });

  useEffect(() => {
    if (!session || carregando) return;
    const intervalo = erro ? 90000 : 30000;
    const atualizar = () => {
      if (!document.hidden && Date.now() - ultimaContagem.current >= intervalo) recarregar();
    };
    const timer = setTimeout(atualizar, intervalo);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, [session, carregando, erro, recarregar]);

  useEffect(() => {
    if (Date.now() - ultimaContagem.current >= INTERVALO_MINIMO_MS) recarregar();
  }, [pathname, recarregar]);

  useEffect(() => {
    window.addEventListener(EVENTO_PENDENCIAS, recarregar);
    return () => window.removeEventListener(EVENTO_PENDENCIAS, recarregar);
  }, [recarregar]);

  return session && (!carregando || recarregando) && dados ? dados : SEM_PENDENCIAS;
}
