import { lazy, Suspense, useState } from "react";
import { createPortal } from "react-dom";
import { MessageCircle } from "lucide-react";
import { acceptChat, getChat } from "../../api/chat";
import TradeSafetyDialog from "../TradeSafetyDialog/TradeSafetyDialog";
import s from "./OfferChat.module.css";

const ChatPanel = lazy(() => import("./ChatPanel"));

export default function OfferChat({ offer, unread = 0, onRead, outgoing, incoming, actions, label }) {
  const [chat, setChat] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function open(consent) {
    if (busy) return;
    setBusy(true);
    setError("");
    setChat(null);
    try {
      if (consent) await acceptChat(offer.id, consent);
      setChat(await getChat(offer.id));
    } catch (err) {
      setError(err.message || "Falha ao abrir a conversa. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  const close = () => setChat(null);
  return (
    <>
      <button className={s.launch} type="button" onClick={() => open()} disabled={busy}>
        <MessageCircle size={17} aria-hidden="true" />
        {busy ? "Abrindo…" : "Conversar"}
        {unread > 0 && <strong aria-label={`${unread} não lidas`}>{unread}</strong>}
      </button>
      {error && <span className={s.error} role="alert">{error}</span>}
      {chat && createPortal(chat.accepted ? (
        <Suspense fallback={<span role="status">Abrindo conversa…</span>}>
          <ChatPanel outgoing={outgoing} incoming={incoming} actions={actions} label={label} initial={chat} offer={offer} onRead={onRead} close={close} />
        </Suspense>
      ) : (
        <TradeSafetyDialog confirmLabel="Entrar na conversa" onCancel={close} onConfirm={open} />
      ), document.body)}
    </>
  );
}
