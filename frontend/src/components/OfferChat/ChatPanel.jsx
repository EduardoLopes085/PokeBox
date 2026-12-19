import { useLayoutEffect, useRef, useState } from "react";
import { Ban, CheckCheck, Flag, LockKeyhole, MessageCircle, Send, X } from "lucide-react";
import { blockUser, reportChat } from "../../api/chat";
import LadoNegociacao from "../LadoNegociacao/LadoNegociacao";
import ConfirmModal from "../ConfirmModal/ConfirmModal";
import { useChat } from "./useChat";
import s from "./OfferChat.module.css";

const time = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });
const date = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

function Messages({ messages, loading, older, hasOlder, typing }) {
  const list = useRef(null);
  const anchor = useRef(null);
  const last = messages.at(-1)?.id;
  useLayoutEffect(() => {
    const node = list.current;
    if (anchor.current) {
      node.scrollTop += node.scrollHeight - anchor.current;
      anchor.current = null;
    } else {
      node.scrollTop = node.scrollHeight;
    }
  }, [last, messages.length]);

  return (
    <div className={s.list} ref={list} role="log" tabIndex={0} aria-label="Histórico da conversa">
      {hasOlder && (
        <button type="button" className={s.older} disabled={loading} onClick={() => {
          anchor.current = list.current.scrollHeight;
          older();
        }}>Ver anteriores</button>
      )}
      {!messages.length && (
        <div className={s.empty}>
          <MessageCircle size={30} aria-hidden="true" />
          <strong>Comece a conversa</strong>
          <p>Pergunte sobre o estado das cartas ou combine um encontro em local público.</p>
        </div>
      )}
      {messages.map((message, index) => {
        const when = new Date(message.createdAt);
        const first = index === 0 || date.format(when) !== date.format(new Date(messages[index - 1].createdAt));
        return (
          <div key={message.id}>
            {first && <p className={s.day}>{date.format(when)}</p>}
            <div className={message.mine ? s.mine : s.theirs}>
              <p dir="auto">{message.text}</p>
              <time dateTime={message.createdAt}>
                {time.format(when)}
                {message.mine && message.readAt && <CheckCheck size={15} aria-label="Lida" />}
              </time>
            </div>
          </div>
        );
      })}
      {typing && <span className={s.typing}>Digitando…</span>}
    </div>
  );
}

export default function ChatPanel({ offer, initial, close, onRead, outgoing, incoming, actions, label }) {
  const { chat, connected, typing, signalTyping, error, setError, refresh, older, send } = useChat(offer.id, initial, onRead);
  const dialog = useRef(null);
  const draft = useRef(null);
  const [text, setText] = useState("");
  const [action, setAction] = useState("");
  const [reason, setReason] = useState("FRAUD");
  const [details, setDetails] = useState("");
  const [reported, setReported] = useState(false);
  const [busy, setBusy] = useState(false);

  useLayoutEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  async function run(task) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    if (busy || !text.trim() || !connected) return;
    run(async () => {
      if (draft.current?.text !== text) draft.current = { clientId: crypto.randomUUID(), text };
      await send(draft.current);
      draft.current = null;
      setText("");
    });
  }

  const report = action === "report";
  const blockLabel = chat.blockedByMe ? "Desbloquear" : "Bloquear";

  function confirm() {
    run(async () => {
      if (report) {
        await reportChat(offer.id, reason, details);
        setReported(true);
      } else {
        await blockUser(offer.id, !chat.blockedByMe);
        await refresh();
      }
      setAction("");
    });
  }

  return (
    <dialog ref={dialog} onCancel={close} className={s.panel} aria-label="Conversa privada">
      <div className={s.workspace}>
        <details className={s.terms} open={window.matchMedia?.("(min-width: 781px)")?.matches ?? true}>
          <summary>
            <span>{offer.tradeId ? "Cartas da troca" : "Proposta · Versão " + (offer.revision ?? 1)}</span>
            {label && <strong>{label}</strong>}
          </summary>
          <div className={s.cards}>
            <LadoNegociacao compacto titulo="Você dá" itens={outgoing} />
            <LadoNegociacao compacto titulo="Você recebe" itens={incoming} />
            {offer.message && <blockquote>“{offer.message}”</blockquote>}
            {actions?.(close)}
          </div>
        </details>
        <div className={s.conversation}>
      <header>
        <div>
          <h2>@{chat.partner}</h2>
          <p>{offer.listing?.card?.name || "Negociação"} · Conversa privada</p>
        </div>
        <button type="button" className={s.icon} onClick={close} aria-label="Fechar conversa"><X /></button>
      </header>
      {chat.accepted ? (
        <>
          <div className={s.actions}>
            <button type="button" onClick={() => setAction("block")}><Ban size={15} />{blockLabel}</button>
            <button type="button" disabled={reported} onClick={() => setAction("report")}>
              <Flag size={15} />{reported ? "Denúncia recebida" : "Denunciar"}
            </button>
          </div>
          <Messages messages={chat.messages} typing={typing && !chat.blocked} loading={busy}
            hasOlder={!!chat.nextCursor} older={() => run(older)} />
          {error && !action && <p role="alert" className={s.error}>{error}</p>}
          {chat.archived || chat.blocked ? (
            <p className={s.note}>{chat.archived ? "Conversa arquivada. Você ainda pode ler o histórico." : "Envio de mensagens indisponível."}</p>
          ) : (
            <>
              <p className={s.note}>
                <LockKeyhole size={14} aria-hidden="true" />
                {!connected ? "Conectando ao chat…" : chat.archiveAt
                  ? `O chat será arquivado às ${time.format(new Date(chat.archiveAt))}.`
                  : "Evite compartilhar endereço, documentos ou telefone."}
              </p>
              <form className={s.form} onSubmit={submit}>
                <textarea rows={2} placeholder="Escreva uma mensagem" aria-label="Mensagem" maxLength={1000}
                  readOnly={busy} value={text}
                  onChange={(event) => { setText(event.target.value); signalTyping(); }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
                  }} />
                <button aria-label="Enviar mensagem" className={s.icon} type="submit" disabled={!text.trim() || !connected || busy}>
                  <Send size={20} aria-hidden="true" />
                </button>
              </form>
            </>
          )}
        </>
      ) : <p className={s.note}>Reabra a conversa para revisar o aviso de segurança.</p>}
        </div>
      </div>
      {action && (
        <ConfirmModal aberto titulo={report ? "Denunciar conversa" : blockLabel + " colecionador?"}
          mensagem={report ? "A denúncia ficará associada a esta conversa para revisão."
            : chat.blockedByMe ? "Vocês poderão voltar a negociar."
              : "Isso impede novas mensagens e propostas entre vocês. Trocas em andamento continuam disponíveis."}
          textoConfirmar={report ? "Enviar denúncia" : blockLabel}
          onConfirmar={confirm} ocupado={busy} onCancelar={() => setAction("")}>
          {report && (
            <div className={s.report}>
              <label>Motivo
                <select value={reason} onChange={(e) => setReason(e.target.value)}>
                  <option value="FRAUD">Suspeita de golpe</option>
                  <option value="ABUSE">Assédio ou ameaça</option>
                  <option value="SPAM">Spam</option>
                  <option value="OTHER">Outro motivo</option>
                </select>
              </label>
              <label>Detalhes (opcional)
                <textarea maxLength={500} value={details} onChange={(e) => setDetails(e.target.value)} />
              </label>
            </div>
          )}
          {error && <p role="alert" className={s.error}>{error}</p>}
        </ConfirmModal>
      )}
    </dialog>
  );
}
