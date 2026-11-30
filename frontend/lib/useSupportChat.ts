"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "./api";
import { getSocket } from "./socket";
import { useSession } from "./sessionContext";

export interface ChatMessage {
  id?: string | number;
  conversationId?: string;
  senderId: string;
  text: string;
  createdAt?: string;
}

/** Opens (or resumes) the signed-in user's support conversation and keeps it live over the socket. */
export function useSupportChat(enabled: boolean) {
  const { user, token } = useSession();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !user || conversationId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const convRes = await apiFetch("/chat/conversation", { method: "POST", body: JSON.stringify({}) }, token);
        const convData = await convRes.json();
        if (!convData.success || !convData.conversation) throw new Error(convData.error || "Support is unavailable right now.");
        const id = convData.conversation.id;
        const msgRes = await apiFetch(`/chat/${id}/messages`, {}, token);
        const msgData = await msgRes.json();
        if (cancelled) return;
        setConversationId(id);
        if (msgData.success) setMessages(msgData.messages || []);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Couldn't connect to support.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled, user, token, conversationId]);

  useEffect(() => {
    if (!conversationId || !user) return;
    const socket = getSocket();
    socket.emit("join_conversation", conversationId);
    if (enabled) socket.emit("mark_as_read", { conversationId, userId: user.id });

    const onMessage = (msg: ChatMessage) => {
      if (msg.conversationId !== conversationId) return;
      setMessages((prev) => [...prev, msg]);
      if (enabled) socket.emit("mark_as_read", { conversationId, userId: user.id });
    };
    socket.on("receive_message", onMessage);
    return () => {
      socket.off("receive_message", onMessage);
    };
  }, [conversationId, user, enabled]);

  const send = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || !conversationId || !user) return false;
      getSocket().emit("send_message", { conversationId, senderId: user.id, text: trimmed });
      return true;
    },
    [conversationId, user],
  );

  return { messages, loading, error, send, ready: !!conversationId, userId: user?.id };
}
