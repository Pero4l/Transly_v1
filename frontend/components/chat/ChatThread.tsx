"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCheck, Headphones, Loader2, SendHorizontal } from "lucide-react";
import type { ChatMessage } from "@/lib/useSupportChat";
import { cn } from "@/lib/cn";

const time = (d?: string) => new Date(d || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const dayLabel = (d?: string) => {
  const date = new Date(d || Date.now());
  const today = new Date();
  const yesterday = new Date(Date.now() - 86400000);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
};

export function ChatThread({
  messages,
  selfId,
  loading,
  error,
  onSend,
  disabled,
  emptyTitle = "How can we help?",
  emptyText = "Send us a message and our support team will reply here.",
  className = "",
}: {
  messages: ChatMessage[];
  selfId?: string;
  loading?: boolean;
  error?: string | null;
  onSend: (text: string) => boolean | void;
  disabled?: boolean;
  emptyTitle?: string;
  emptyText?: string;
  className?: string;
}) {
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSend(input) !== false) setInput("");
  };

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
      <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50/60 px-4 py-5">
        {loading ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-orange-600" /> Connecting to support…
          </div>
        ) : error ? (
          <div className="flex h-full items-center justify-center text-center text-sm text-red-600">{error}</div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 ring-1 ring-orange-100">
              <Headphones className="h-6 w-6" />
            </div>
            <p className="font-semibold text-slate-900">{emptyTitle}</p>
            <p className="mt-1 max-w-xs text-sm text-slate-500">{emptyText}</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {messages.map((m, i) => {
              const mine = m.senderId === selfId;
              const prev = messages[i - 1];
              const newDay = !prev || dayLabel(prev.createdAt) !== dayLabel(m.createdAt);
              const grouped = !newDay && prev?.senderId === m.senderId;
              return (
                <div key={m.id ?? i}>
                  {newDay && (
                    <div className="my-4 flex justify-center">
                      <span className="rounded-full bg-white px-3 py-1 text-[11px] font-medium text-slate-500 shadow-sm ring-1 ring-slate-200">{dayLabel(m.createdAt)}</span>
                    </div>
                  )}
                  <div className={cn("flex", mine ? "justify-end" : "justify-start", !grouped && "pt-2")}>
                    <div
                      className={cn(
                        "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed",
                        mine ? "rounded-br-md bg-orange-600 text-white" : "rounded-bl-md bg-white text-slate-800 shadow-sm ring-1 ring-slate-200/70",
                      )}
                    >
                      <p className="whitespace-pre-wrap break-words">{m.text}</p>
                      <p className={cn("mt-0.5 flex items-center justify-end gap-1 text-[10px]", mine ? "text-orange-100" : "text-slate-400")}>
                        {time(m.createdAt)}
                        {mine && <CheckCheck className="h-3 w-3" />}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>
        )}
      </div>

      <form onSubmit={submit} className="flex items-center gap-2 border-t border-slate-100 bg-white p-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Write a message…"
          aria-label="Message"
          disabled={disabled}
          className="field h-11 min-h-0 flex-1 rounded-full bg-slate-50 px-4 shadow-none"
        />
        <button
          type="submit"
          disabled={disabled || !input.trim()}
          aria-label="Send message"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-600 text-white transition-all hover:bg-orange-700 disabled:opacity-40"
        >
          <SendHorizontal className="h-[18px] w-[18px]" />
        </button>
      </form>
    </div>
  );
}
