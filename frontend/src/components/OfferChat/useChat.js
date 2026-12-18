import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { getChat } from "../../api/chat";
import { LocalTokenStore } from "../../auth/localTokenStore";
import { CONFIG } from "../../config";

function merge(previous, latest) {
  const rows = new Map(previous.map((item) => [item.id, item]));
  latest.forEach((item) => rows.set(item.id, item));
  return [...rows.values()].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)
  );
}

export function useChat(id, initial, onRead) {
  const [chat, setChat] = useState(initial);
  const [connected, setConnected] = useState(false);
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState("");
  const socketRef = useRef(null);
  const lastTyping = useRef(0);
  const generation = useRef(0);
  const invalidate = useCallback(() => { generation.current++; }, []);

  const refresh = useCallback(async () => {
    const current = ++generation.current;
    try {
      const data = await getChat(id);
      if (current !== generation.current) return;
      if (!data.accepted) {
        socketRef.current?.disconnect();
        setChat(data);
        return;
      }
      setChat((old) => ({
        ...data,
        messages: merge(old.messages, data.messages),
        nextCursor: old.nextCursor,
      }));
    } catch (err) {
      if (current === generation.current) setError(err.message);
    }
  }, [id]);

  useEffect(() => {
    const tokenStore = new LocalTokenStore();
    const socket = io(CONFIG.apiBaseUrl, {
      transports: ["websocket"],
      auth: (done) => done({ offerId: id, token: tokenStore.get() }),
    });
    let timer;
    socketRef.current = socket;
    socket.on("connect", () => {
      setConnected(true);
      setError("");
      refresh();
    });
    socket.on("changed", () => {
      setTyping(false);
      refresh();
    });
    socket.on("typing", () => {
      setTyping(true);
      clearTimeout(timer);
      timer = setTimeout(() => setTyping(false), 2800);
    });
    socket.on("disconnect", () => {
      setConnected(false);
      setTyping(false);
    });
    socket.on("connect_error", () => setError("Falha ao conectar. Confira sua sessão e tente novamente."));
    const resume = () => { if (!document.hidden) refresh(); };
    document.addEventListener("visibilitychange", resume);
    return () => {
      invalidate();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [id, refresh, invalidate]);

  const unread = chat.messages?.findLast((item) => !item.mine && !item.readAt);
  useEffect(() => {
    if (!unread || !connected) return;
    const read = () => {
      if (document.hidden) return;
      socketRef.current.timeout(8000).emit("read", unread.id, (err, result) => {
        if (!err && result?.ok) {
          onRead?.();
          setChat((old) => ({
            ...old, messages: old.messages.map((item) => !item.mine && !item.readAt && item.createdAt <= unread.createdAt ? { ...item, readAt: true } : item),
          }));
        }
      });
    };
    read();
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, [connected, unread, onRead]);

  useEffect(() => {
    if (!chat.archiveAt || chat.archived) return;
    const timeout = setTimeout(refresh, Math.max(1000, new Date(chat.archiveAt).getTime() - Date.now() + 100));
    return () => clearTimeout(timeout);
  }, [chat.archiveAt, chat.archived, refresh]);

  async function older() {
    const page = await getChat(id, chat.nextCursor);
    if (!page.accepted) return;
    setChat((old) => ({ ...old, messages: merge(page.messages, old.messages), nextCursor: page.nextCursor }));
  }

  function signalTyping() {
    if (!connected || Date.now() - lastTyping.current < 1500) return;
    socketRef.current.volatile.emit("typing");
    lastTyping.current = Date.now();
  }

  async function send(payload) {
    const socket = socketRef.current;
    if (!socket.connected) throw new Error("Aguarde a reconexão para enviar.");
    const result = await socket.timeout(8000).emitWithAck("send", payload).catch(() => null);
    if (!result?.ok) {
      refresh();
      throw new Error(result?.error || "Sem confirmação. Reenvie a mensagem sem editar para evitar duplicação.");
    }
  }

  return { chat, connected, typing, signalTyping, error, setError, refresh, older, send };
}
