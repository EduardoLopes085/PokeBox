import { useSyncExternalStore } from "react";
import { getUnread } from "../api/chat";
import { useSession } from "../auth/useSession";

const contagens = new WeakMap();
const vazio = { total: 0, byOffer: {} };
const visitante = { subscribe: () => () => {}, snapshot: () => vazio };

// Uma consulta por sessão, compartilhada entre o cabeçalho e a lista visível.
function criarContagem() {
  const ouvintes = new Set();
  let timer;
  let versao = 0;
  let dados = { ...vazio, onRead: atualizar };

  async function atualizar() {
    clearTimeout(timer);
    if (document.hidden || !ouvintes.size) return;
    const pedido = ++versao;
    try {
      const resultado = await getUnread();
      if (versao !== pedido) return;
      dados = { ...resultado, onRead: atualizar };
      ouvintes.forEach((ouvinte) => ouvinte());
    } catch {
      // Mantenha o último total durante uma falha de rede.
    } finally {
      if (versao === pedido) timer = setTimeout(atualizar, 45000);
    }
  }

  return {
    snapshot: () => dados,
    subscribe(ouvinte) {
      ouvintes.add(ouvinte);
      if (ouvintes.size === 1) {
        document.addEventListener("visibilitychange", atualizar);
        atualizar();
      }
      return () => {
        ouvintes.delete(ouvinte);
        if (!ouvintes.size) {
          document.removeEventListener("visibilitychange", atualizar);
          clearTimeout(timer);
          versao++;
        }
      };
    },
  };
}

export function useChatUnread() {
  const session = useSession();
  if (session && !contagens.has(session)) contagens.set(session, criarContagem());
  const contador = contagens.get(session) ?? visitante;
  return useSyncExternalStore(contador.subscribe, contador.snapshot);
}
