import { useEffect, useRef, useState } from "react";
import { Plus, Send, X } from "lucide-react";
import { listCollection } from "../../api/collection";
import { listOfferAlternatives } from "../../api/offers";
import { useListaPaginada } from "../../hooks/useListaPaginada";
import { LIMITE_CARTAS_OFERTA, filtrarPorNome, unirPorId } from "../../utils/oferta";
import Aviso from "../Aviso/Aviso";
import CampoBusca from "../CampoBusca/CampoBusca";
import ImagemCarta from "../ImagemCarta/ImagemCarta";
import TradeSafetyDialog from "../TradeSafetyDialog/TradeSafetyDialog";
import { Mudancas } from "./Historico";
import { descricao, diferencas } from "./revisoes";
import s from "./negociacao.module.css";

async function alternativas(id) {
  const anuncios = await listOfferAlternatives(id);
  return { items: anuncios.map(({ item, card, quantity }) => ({ ...item, card, available: quantity })) };
}

function Carta({ item, children }) {
  const { card } = item;
  return (
    <div className={s.carta}>
      <ImagemCarta className={s.miniatura} src={card.image?.small ?? card.image?.large ?? card.imageUrl} alt={card.name} />
      <div><strong>{card.name}</strong><small>{descricao(item)}</small></div>
      {children}
    </div>
  );
}

function Quantidade({ item, max, aoMudar }) {
  if (max === 1 && item.quantity === 1) return <strong>1×</strong>;
  return (
    <input type="number" aria-label={`Quantidade de ${item.card.name}`} min="1" max={max} required
      value={item.quantity} onChange={(e) => aoMudar(e.target.value)} />
  );
}

export default function Contraproposta({ oferta, anunciante, ocupado, erro, aoEnviar, aoFechar }) {
  const { listing } = oferta;
  const leilao = Boolean(listing.auctionEndsAt);
  const [quantidade, setQuantidade] = useState(oferta.quantity);
  const [itens, setItens] = useState(() => oferta.items.filter((item) => item.collectionItemId));
  const [mensagem, setMensagem] = useState("");
  const [busca, setBusca] = useState("");
  const [pendente, setPendente] = useState(null);
  const titulo = useRef(null);
  const tentativa = useRef(null);
  const lista = useListaPaginada(
    (page) => anunciante ? alternativas(oferta.id) : listCollection({ page, q: busca || undefined }),
    anunciante ? oferta.id : busca
  );
  const originais = oferta.items.filter((i) => i.collectionItemId).map((i) => ({
    ...i, id: i.collectionItemId, available: i.quantity,
  }));
  const opcoes = anunciante
    ? filtrarPorNome(unirPorId(originais, lista.itens), busca)
    : unirPorId(lista.itens, filtrarPorNome(originais, busca));
  const candidatas = opcoes.filter((c) => c.available > 0 && !itens.some((i) => i.collectionItemId === c.id));
  const anunciada = { ...listing.item, card: listing.card, quantity: quantidade };
  const atual = { listing, quantity: Number(quantidade), items: itens.map((i) => ({ ...i, quantity: Number(i.quantity) })) };
  const mudancas = diferencas(oferta, atual, anunciante);
  const incompleta = !atual.quantity || atual.items.some((i) => i.quantity < 1);
  const semAlternativas = anunciante && !lista.erro && !lista.carregando && !busca && !candidatas.length
    && listing.quantity === 1 && itens.length === 1 && itens[0].quantity === 1 && !mudancas.length;
  const podeEnviar = !ocupado && !incompleta && mudancas.length > 0 && itens.length > 0;

  useEffect(() => {
    titulo.current.focus();
  }, []);

  function revisar(evento) {
    evento.preventDefault();
    if (!podeEnviar) return;
    const dados = {
      expectedRevision: oferta.revision ?? 1,
      quantity: atual.quantity,
      items: atual.items.map(({ collectionItemId, quantity }) => ({ collectionItemId, quantity })),
      ...(mensagem.trim() && { message: mensagem.trim() }),
    };
    const chave = JSON.stringify(dados);
    if (tentativa.current?.chave !== chave) tentativa.current = { chave, clientId: crypto.randomUUID() };
    setPendente({ ...dados, clientId: tentativa.current.clientId });
  }

  const ladoAnuncio = (
    <div>
      <h4>{anunciante ? "Você dá" : "Você recebe"}</h4>
      <Carta item={anunciada}><Quantidade item={anunciada} max={listing.quantity} aoMudar={setQuantidade} /></Carta>
    </div>
  );

  return (
    <form className={s.painel} onSubmit={revisar}>
      <div>
        <h3 tabIndex={-1} ref={titulo}>{leilao ? "Editar oferta" : "Fazer contraproposta"}</h3>
        <p>Ao enviar, a versão {oferta.revision ?? 1} ficará apenas no histórico. As cartas continuam disponíveis até o aceite.</p>
      </div>
      <fieldset disabled={ocupado} className={s.campos}>
        <div className={s.lados}>
          {anunciante && ladoAnuncio}
          <div>
            <h4>{anunciante ? "Você recebe" : "Você dá"}</h4>
            {!itens.length && <p>Escolha pelo menos uma carta abaixo.</p>}
            {itens.map((item) => {
              const anterior = oferta.items.find((i) => i.collectionItemId === item.collectionItemId);
              const limite = anunciante ? anterior?.quantity ?? item.available : item.available;
              return (
                <Carta key={item.collectionItemId} item={item}>
                  <Quantidade item={item} max={limite} aoMudar={(quantity) => setItens(itens.map((i) => i === item ? { ...i, quantity } : i))} />
                  <button type="button" className={s.discreto} aria-label={`Remover ${item.card.name}`}
                    onClick={() => setItens(itens.filter((i) => i !== item))}>
                    <X size={18} aria-hidden="true" />
                  </button>
                </Carta>
              );
            })}
          </div>
          {!anunciante && ladoAnuncio}
        </div>
        <div className={s.selecao}>
          <CampoBusca rotulo={anunciante ? `Buscar nos anúncios de @${oferta.proposer.username}` : "Buscar na sua coleção"}
            placeholder="Nome da carta" valor={busca} onMudar={setBusca} />
          {anunciante && <p>Você pode pedir outras cartas anunciadas para troca direta. A outra pessoa decide se aceita.</p>}
          <Aviso erro={lista.erro} />
          {lista.erro && <button type="button" className={s.secundaria} onClick={lista.tentarDeNovo}>Tentar de novo</button>}
          {lista.carregando && <p role="status">Carregando cartas…</p>}
          {!lista.carregando && !lista.erro && !candidatas.length && !lista.temMais && (
            <p>{semAlternativas ? "Sem outras cartas ou quantidades disponíveis. Use o chat para combinar outra opção." : "Nenhuma outra carta disponível nessa seleção."}</p>
          )}
          {itens.length >= LIMITE_CARTAS_OFERTA && <p>Remova uma carta para adicionar outra. O limite é de {LIMITE_CARTAS_OFERTA}.</p>}
          <div className={s.opcoes}>
            {candidatas.map((item) => (
              <Carta key={item.id} item={item}>
                <button type="button" className={s.secundaria} aria-label={`Adicionar ${item.card.name}`}
                  disabled={itens.length >= LIMITE_CARTAS_OFERTA}
                  onClick={() => setItens([...itens, { ...item, collectionItemId: item.id, quantity: 1 }])}>
                  <Plus size={18} aria-hidden="true" />
                </button>
              </Carta>
            ))}
          </div>
          {(lista.temMais || lista.carregandoMais) && <button type="button" className={s.secundaria} onClick={lista.carregarMais} disabled={lista.carregandoMais}>Carregar mais cartas</button>}
        </div>
        <label className={s.mensagem}>Mensagem opcional
          <input maxLength={500} value={mensagem} onChange={(e) => setMensagem(e.target.value)} placeholder="Explique o que você quer ajustar…" />
        </label>
        <div aria-live="polite">
          {incompleta || !itens.length ? <p>Selecione cartas e quantidades válidas dos dois lados.</p> :
            mudancas.length > 0 ? <><h4>O que muda</h4><Mudancas itens={mudancas} /></> :
            <p>Para enviar uma nova versão, altere uma carta ou quantidade.</p>}
        </div>
        <Aviso erro={erro} />
        <div className={s.fim}>
          <button type="button" className={s.secundaria} onClick={aoFechar}>Voltar</button>
          <button type="submit" className={s.enviar} disabled={!podeEnviar}>
            <Send size={16} aria-hidden="true" />{ocupado ? "Enviando…" : leilao ? "Salvar oferta" : "Enviar contraproposta"}
          </button>
        </div>
      </fieldset>
      {pendente && <TradeSafetyDialog onCancel={() => setPendente(null)} onConfirm={(safetyAcceptance) => {
        setPendente(null);
        aoEnviar({ ...pendente, safetyAcceptance });
      }} />}
    </form>
  );
}
