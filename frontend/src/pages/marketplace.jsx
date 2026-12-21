import { useSearchParams } from "react-router-dom";
import { SearchX } from "lucide-react";
import { getCardFilters } from "../api/cards";
import { listListings } from "../api/listings";
import { useSession } from "../auth/useSession";
import Atualizando from "../components/Atualizando/Atualizando";
import Aviso from "../components/Aviso/Aviso";
import CartaAnuncio from "../components/CartaAnuncio/CartaAnuncio";
import FiltrosMarketplace from "../components/FiltrosMarketplace/FiltrosMarketplace";
import GradeCartas, { ItemGrade } from "../components/GradeCartas/GradeCartas";
import Paginacao from "../components/Paginacao/Paginacao";
import SelosFiltro from "../components/SelosFiltro/SelosFiltro";
import { useCarregar } from "../hooks/useCarregar";
import s from "../styles/vitrine.module.css";
import { LIMITE_BUSCA } from "../utils/busca";
import { temPalavra, usernameValido } from "../utils/filtrosMarketplace";
import { ACABAMENTOS, CONDICOES, ORDENACOES, TIPOS } from "../utils/rotulos";
import { UFS } from "../utils/perfil";

const CAMPOS_PAINEL = ["username", "auction", "condition", "finish", "firstEdition", "type", "rarity", "wishlist", "city", "state"];
const CAMPOS_FILTRO = ["cardId", ...CAMPOS_PAINEL];
const VAZIOS = Object.fromEntries(CAMPOS_FILTRO.map((campo) => [campo, ""]));

const VALIDOS = { condition: CONDICOES, finish: ACABAMENTOS, firstEdition: { true: "", false: "" }, type: TIPOS, state: Object.fromEntries(UFS.map((uf) => [uf, uf])) };

function valorValido(campo, valor) {
  if (campo === "auction") return valor === "true" || valor === "false";
  if (campo === "username") return usernameValido(valor);
  return !VALIDOS[campo] || Object.hasOwn(VALIDOS[campo], valor);
}

function semVazios(filtros) {
  return Object.fromEntries(Object.entries(filtros).filter(([, valor]) => valor));
}

function rotuloDoSelo(campo, valor, nomeDaCarta) {
  switch (campo) {
    case "auction":
      return valor === "true" ? "Leilões" : "Trocas diretas";
    case "cardId":
      return nomeDaCarta ? `Carta: ${nomeDaCarta} (${valor})` : `Carta: ${valor}`;
    case "username":
      return `@${valor}`;
    case "condition":
      return `Condição: ${CONDICOES[valor] ?? valor}`;
    case "finish":
      return `Acabamento: ${ACABAMENTOS[valor] ?? valor}`;
    case "firstEdition":
      return valor === "true" ? "Só 1ª edição" : "Sem 1ª edição";
    case "type":
      return `Tipo: ${TIPOS[valor] ?? valor}`;
    case "rarity":
      return `Raridade: ${valor}`;
    case "wishlist":
      return "Só da minha wishlist";
    case "city":
      return `Cidade: ${valor}`;
    case "state":
      return `UF: ${valor}`;
    default:
      return valor;
  }
}

export default function MarketplacePage() {
  const sessao = useSession();
  return <VitrineMarketplace key={sessao?.user?.username ?? ""} sessao={sessao} />;
}

function VitrineMarketplace({ sessao }) {
  const [params, setParams] = useSearchParams();
  const meuUsername = sessao?.user?.username;

  const q = (params.get("q") ?? "").trim();
  const sortPedido = params.get("sort") ?? "";
  const sort = sortPedido !== "recent" && Object.hasOwn(ORDENACOES, sortPedido) ? sortPedido : "";
  const paginaPedida = Number(params.get("page") ?? 1);
  const page = Number.isInteger(paginaPedida) && paginaPedida > 0 ? paginaPedida : 1;
  const estadoPedido = (params.get("state") ?? "").toUpperCase();
  const estadoValido = UFS.includes(estadoPedido);
  const filtros = Object.fromEntries(
    CAMPOS_FILTRO.map((campo) => {
      const valor = campo === "state" ? estadoPedido : params.get(campo) ?? "";
      if (campo === "city" && !estadoValido) return [campo, ""];
      return [campo, valorValido(campo, valor) ? valor : ""];
    })
  );
  const soWishlist = filtros.wishlist === "1" && Boolean(sessao);
  const buscaLonga = q.length > LIMITE_BUSCA;
  const buscaCurta = !buscaLonga && q !== "" && !temPalavra(q);
  const qApi = buscaCurta || buscaLonga ? "" : q;
  const filtrosApi = semVazios({
    ...filtros,
    city: filtros.state && filtros.city.length >= 1 ? filtros.city : "",
    state: filtros.state,
    wishlist: soWishlist ? "true" : "",
    includeWishlist: meuUsername ? "true" : "",
    q: qApi,
    sort,
  });
  const { dados, erro, carregando, recarregar } = useCarregar(
    () => listListings({ ...filtrosApi, page, limit: 24 }),
    JSON.stringify({ ...filtrosApi, page, usuario: meuUsername }),
    { descartarDadosAntigosEmErro: true },
  );

  const raridades = useCarregar(async () => (await getCardFilters("en")).rarities ?? [], "en");

  function atualizar(mudancas, reiniciarPagina = true) {
    const novos = new URLSearchParams(params);
    for (const [campo, valor] of Object.entries(mudancas)) {
      if (valor) novos.set(campo, String(valor));
      else novos.delete(campo);
    }
    if (reiniciarPagina) novos.delete("page");
    setParams(novos);
  }

  function limparFiltros() {
    atualizar(VAZIOS);
  }

  const idsWishlist = meuUsername ? new Set(dados?.wishlistCardIds) : null;
  const primeiraCarga = carregando && !dados;
  const nomeDaCarta = dados?.items.find((anuncio) => anuncio.card.id === filtros.cardId)?.card.name;
  const selos = CAMPOS_FILTRO.filter((campo) => filtros[campo] && (campo !== "wishlist" || sessao)).map((campo) => ({
    campo,
    rotulo: rotuloDoSelo(campo, filtros[campo], nomeDaCarta),
  }));
  const anuncios = dados?.items ?? [];
  const painel = Object.fromEntries(CAMPOS_PAINEL.map((campo) => [campo, filtros[campo]]));

  return (
    <div className={s.pagina}>
      <div className={s.fixos}>
        <header className={s.cabecalho}>
          <h1>Marketplace</h1>
          <p>Encontre cartas e proponha trocas com colecionadores.</p>
        </header>
        <div className={s.barra}>
          <label className={`${s.campo} ${s.campoOrdenacao}`}>
            Ordenar por
            <select value={sort} onChange={(e) => atualizar({ sort: e.target.value })}>
              <option value="">{ORDENACOES.recent}</option>
              <option value="oldest">{ORDENACOES.oldest}</option>
              <option value="name">{ORDENACOES.name}</option>
            </select>
          </label>
          <div className={s.localidade}>
            <label className={`${s.campo} ${s.campoEstado}`}>
              Estado (UF)
              <select
                value={filtros.state}
                onChange={(evento) => atualizar({ state: evento.target.value, city: "" })}
              >
                <option value="">Todas as UFs</option>
                {UFS.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
              </select>
            </label>
            <label className={`${s.campo} ${s.campoCidade}`}>
              Cidade
              <input
                type="search"
                value={filtros.city}
                placeholder={filtros.state ? "Todas as cidades" : "Selecione uma UF"}
                maxLength={100}
                disabled={!filtros.state}
                onChange={(evento) => atualizar({ city: evento.target.value })}
              />
            </label>
            {sessao?.user?.city && sessao?.user?.state && (
              <button
                type="button"
                className={s.usarMinhaCidade}
                onClick={() => atualizar({ city: sessao.user.city, state: sessao.user.state })}
              >
                Minha cidade
              </button>
            )}
          </div>
          <FiltrosMarketplace
            variante="barra"
            filtros={painel}
            raridades={raridades}
            logado={Boolean(sessao)}
            onAlterar={(campo, valor) => atualizar({ [campo]: valor })}
            onLimpar={limparFiltros}
            onAplicar={atualizar}
          />
        </div>
        <p className={s.ajudaLocalidade}>A busca inclui somente anúncios de pessoas que ativaram a descoberta regional.</p>
      </div>
      <div className={s.layout}>
        <FiltrosMarketplace
          variante="painel"
          filtros={painel}
          raridades={raridades}
          logado={Boolean(sessao)}
          onAlterar={(campo, valor) => atualizar({ [campo]: valor })}
          onLimpar={limparFiltros}
          onAplicar={atualizar}
        />
        <section className={s.resultados} aria-label="Anúncios do marketplace">
          <div className={s.resumo} role="status">
            <p>
              {qApi ? (
                <>
                  Resultados para <strong>“{q}”</strong>
                </>
              ) : (
                "Todos os anúncios"
              )}
            </p>
            <span>
              {carregando
                ? "Buscando anúncios…"
                : dados
                  ? `${anuncios.length} ${anuncios.length === 1 ? "anúncio" : "anúncios"} nesta página`
                  : ""}
            </span>
          </div>
          {buscaCurta && <p className={s.dica}>Digite pelo menos 2 letras ou números para buscar pelo nome.</p>}
          {buscaLonga && <p className={s.dica}>A busca aceita até {LIMITE_BUSCA} caracteres.</p>}
          <SelosFiltro selos={selos} onRemover={(campo) => atualizar({ [campo]: "" })} onLimpar={limparFiltros} />
          <Aviso erro={erro} onTentarDeNovo={recarregar} />
          {primeiraCarga && <GradeCartas carregando total={24} variante="catalogo" />}
          {!primeiraCarga && dados && (
            <Atualizando atualizando={carregando}>
              {anuncios.length ? (
                <GradeCartas variante="catalogo">
                  {anuncios.map((anuncio) => (
                    <ItemGrade key={anuncio.id}>
                      <CartaAnuncio
                        anuncio={anuncio}
                        naWishlist={Boolean(idsWishlist?.has(anuncio.card.id))}
                        seuAnuncio={anuncio.owner.username === meuUsername}
                      />
                    </ItemGrade>
                  ))}
                </GradeCartas>
              ) : (
                <div className={s.vazio}>
                  <SearchX size={32} aria-hidden="true" />
                  <h2>Nenhum anúncio encontrado</h2>
                  <p>
                    {soWishlist
                      ? "Nenhum anúncio de cartas da sua wishlist corresponde aos filtros."
                      : "Tente outro nome ou ajuste os filtros para ampliar a busca."}
                  </p>
                  {selos.length > 0 && (
                    <button type="button" className={s.botao} onClick={limparFiltros}>
                      Limpar filtros
                    </button>
                  )}
                </div>
              )}
              {(dados.items.length > 0 || page > 1) && (
                <Paginacao
                  pagina={page}
                  temProxima={dados.pagination?.hasNextPage}
                  carregando={carregando}
                  onIrPara={(novaPagina) => atualizar({ page: novaPagina }, false)}
                />
              )}
            </Atualizando>
          )}
        </section>
      </div>
    </div>
  );
}
