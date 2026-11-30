"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, X } from "lucide-react";
import { ChatThread } from "./ChatThread";
import { getSocket } from "@/lib/socket";
import { useSession } from "@/lib/sessionContext";
import { useSupportChat } from "@/lib/useSupportChat";
import { cn } from "@/lib/cn";

const HIDDEN_ON = ["/chat", "/login", "/signup", "/forgot-password", "/reset-password", "/onboarding"];

export function ChatWidget() {
  const { user } = useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const chat = useSupportChat(open);

  useEffect(() => {
    if (!user) return;
    const socket = getSocket();
    socket.emit("join_personal_room", user.id);
    const onNotify = () => setUnread((n) => (open ? 0 : n + 1));
    socket.on("new_message_notification", onNotify);
    return () => {
      socket.off("new_message_notification", onNotify);
    };
  }, [user, open]);

  if (!user || user.role === "admin") return null;
  if (HIDDEN_ON.includes(pathname || "") || pathname?.startsWith("/admin")) return null;

  return (
    <div className="fixed bottom-5 right-4 z-50 flex flex-col items-end gap-3 sm:right-6">
      {open && (
        <div className="flex h-[min(560px,calc(100vh-7rem))] w-[calc(100vw-2rem)] origin-bottom-right flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_60px_-12px_rgb(15_23_42/0.35)] animate-scale-in sm:w-[380px]">
          <div className="flex items-center justify-between bg-slate-900 px-4 py-3.5 text-white">
            <div className="flex items-center gap-3">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-orange-600 text-sm font-bold">
                T
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-slate-900" />
              </div>
              <div>
                <p className="text-sm font-semibold">Transly Support</p>
                <p className="text-xs text-slate-400">We typically reply in a few minutes</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white">
              <X className="h-5 w-5" />
            </button>
          </div>
          <ChatThread messages={chat.messages} selfId={chat.userId} loading={chat.loading} error={chat.error} onSend={chat.send} disabled={!chat.ready} />
        </div>
      )}

      <button
        onClick={() => {
          setOpen((o) => !o);
          setUnread(0);
        }}
        aria-label={open ? "Close support chat" : "Open support chat"}
        className={cn(
          "relative flex h-14 w-14 items-center justify-center rounded-full text-white shadow-[0_12px_30px_-8px_rgb(234_88_12/0.6)] transition-all hover:scale-105",
          open ? "bg-slate-900" : "bg-orange-600",
        )}
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
        {unread > 0 && !open && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold ring-2 ring-white">
            {unread}
          </span>
        )}
      </button>
    </div>
  );
}
