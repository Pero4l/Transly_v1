"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { EmptyState, Skeleton } from "@/components/ui/Feedback";
import { ChatThread } from "@/components/chat/ChatThread";
import { Avatar, SearchInput } from "@/components/admin/Table";
import { getSocket } from "@/lib/socket";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import type { ChatMessage } from "@/lib/useSupportChat";
import { cn } from "@/lib/cn";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Conversation = any;

export default function AdminChatPage() {
  const { user, token } = useSession();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [query, setQuery] = useState("");

  const otherUser = useCallback((c: Conversation) => (c.user1Id === user?.id ? c.user2 : c.user1) || c.customer || {}, [user]);

  useEffect(() => {
    apiFetch("/chat/conversations", {}, token)
      .then((res) => res.json())
      .then((data) => data.success && setConversations(data.conversations || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  // Load the selected thread
  useEffect(() => {
    if (!selectedId || !user) return;
    const socket = getSocket();
    socket.emit("join_conversation", selectedId);
    socket.emit("mark_as_read", { conversationId: selectedId, userId: user.id });
    apiFetch(`/chat/${selectedId}/messages`, {}, token)
      .then((res) => res.json())
      .then((data) => data.success && setMessages(data.messages || []))
      .catch(() => {})
      .finally(() => setMessagesLoading(false));
  }, [selectedId, user, token]);

  // Live updates for every conversation
  useEffect(() => {
    if (!user) return;
    const socket = getSocket();
    const onMessage = (msg: ChatMessage) => {
      if (msg.conversationId === selectedId) {
        setMessages((prev) => [...prev, msg]);
        socket.emit("mark_as_read", { conversationId: selectedId, userId: user.id });
      }
      setConversations((prev) =>
        prev.map((c) =>
          c.id === msg.conversationId
            ? { ...c, lastMessage: msg.text, updatedAt: msg.createdAt || new Date().toISOString(), unreadCount: msg.conversationId === selectedId || msg.senderId === user.id ? 0 : (c.unreadCount || 0) + 1 }
            : c,
        ),
      );
    };
    const onNotify = (data: { conversationId?: string; text?: string }) => {
      if (data.conversationId && data.conversationId !== selectedId) {
        setConversations((prev) => prev.map((c) => (c.id === data.conversationId ? { ...c, unreadCount: (c.unreadCount || 0) + 1, lastMessage: data.text, updatedAt: new Date().toISOString() } : c)));
      }
    };
    socket.on("receive_message", onMessage);
    socket.on("new_message_notification", onNotify);
    return () => {
      socket.off("receive_message", onMessage);
      socket.off("new_message_notification", onNotify);
    };
  }, [user, selectedId]);

  const send = (text: string) => {
    const t = text.trim();
    if (!t || !selectedId || !user) return false;
    getSocket().emit("send_message", { conversationId: selectedId, senderId: user.id, text: t });
    return true;
  };

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...conversations]
      .filter((c) => {
        const o = otherUser(c);
        return !q || `${o.name || ""} ${o.email || ""} ${c.lastMessage || ""}`.toLowerCase().includes(q);
      })
      .sort((a, b) => +new Date(b.updatedAt || 0) - +new Date(a.updatedAt || 0));
  }, [conversations, query, otherUser]);

  const selected = conversations.find((c) => c.id === selectedId);
  const selectedUser = selected ? otherUser(selected) : null;

  return (
    <div className="flex h-[calc(100dvh-8rem)] gap-6 lg:h-[calc(100dvh-10rem)]">
      {/* Inbox */}
      <Card className={cn("flex w-full flex-col overflow-hidden md:w-80 md:shrink-0", selectedId && "hidden md:flex")}>
        <div className="space-y-3 border-b border-slate-100 p-4">
          <h1 className="text-lg font-semibold text-slate-900">Messages</h1>
          <SearchInput value={query} onChange={setQuery} placeholder="Search conversations" />
        </div>
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="space-y-2 p-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
            </div>
          ) : list.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">{conversations.length ? "No matches" : "No conversations yet"}</p>
          ) : (
            list.map((c) => {
              const o = otherUser(c);
              const unread = c.unreadCount || 0;
              return (
                <button
                  key={c.id}
                  onClick={() => {
                    setSelectedId(c.id);
                    setMessagesLoading(true);
                    setConversations((prev) => prev.map((x) => (x.id === c.id ? { ...x, unreadCount: 0 } : x)));
                  }}
                  className={cn(
                    "flex w-full items-center gap-3 border-l-2 px-4 py-3 text-left transition-colors",
                    c.id === selectedId ? "border-orange-600 bg-orange-50/60" : "border-transparent hover:bg-slate-50",
                  )}
                >
                  <Avatar name={o.name} className="h-10 w-10" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className={cn("truncate text-sm", unread ? "font-semibold text-slate-900" : "font-medium text-slate-700")}>{o.name || "Customer"}</p>
                      <span className="shrink-0 text-[11px] text-slate-400">{c.updatedAt ? timeAgo(c.updatedAt) : ""}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className={cn("truncate text-xs", unread ? "text-slate-700" : "text-slate-500")}>{c.lastMessage || "No messages yet"}</p>
                      {unread > 0 && <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] font-bold text-white">{unread}</span>}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </Card>

      {/* Thread */}
      <Card className={cn("flex min-w-0 flex-1 flex-col overflow-hidden", !selectedId && "hidden md:flex")}>
        {selected ? (
          <>
            <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
              <button onClick={() => setSelectedId(null)} aria-label="Back to inbox" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 md:hidden">
                <ArrowLeft className="h-5 w-5" />
              </button>
              <Avatar name={selectedUser?.name} className="h-10 w-10" />
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">{selectedUser?.name || "Customer"}</p>
                <p className="truncate text-xs text-slate-500">{selectedUser?.email}{selectedUser?.phone ? ` · ${selectedUser.phone}` : ""}</p>
              </div>
            </div>
            <ChatThread
              messages={messages}
              selfId={user?.id}
              loading={messagesLoading}
              onSend={send}
              emptyTitle="No messages yet"
              emptyText="Start the conversation — the customer will see your reply instantly."
            />
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-6">
            <EmptyState icon={MessageCircle} title="Select a conversation" description="Choose a customer from the inbox to read and reply." className="border-0 bg-transparent" />
          </div>
        )}
      </Card>
    </div>
  );
}
