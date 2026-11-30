"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getSocket } from "@/lib/socket";
import { useSession } from "@/lib/sessionContext";
import { timeAgo } from "@/lib/format";
import { useClickOutside } from "@/lib/useClickOutside";
import { cn } from "@/lib/cn";

interface Notification {
  id: string | number;
  message: string;
  read: boolean;
  createdAt: string;
  type?: string;
}

export function NotificationBell({ align = "right" }: { align?: "left" | "right" }) {
  const { user, token } = useSession();
  const [items, setItems] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close, open);

  useEffect(() => {
    if (!user) return;

    apiFetch("/notifications", {}, token)
      .then((res) => res.json())
      .then((data) => data.success && setItems(data.notifications || []))
      .catch(() => {});

    const socket = getSocket();
    socket.emit("join_personal_room", user.id);

    const push = (n: Omit<Notification, "id" | "read">) =>
      setItems((prev) => [{ id: `live-${Date.now()}-${Math.random()}`, read: false, ...n }, ...prev]);

    const onChat = (data: { senderName?: string; text?: string }) =>
      push({
        message: `New message from ${data.senderName || "Support"}: ${(data.text || "").slice(0, 60)}`,
        createdAt: new Date().toISOString(),
        type: "info",
      });
    const onNotification = (data: { message: string; createdAt?: string; type?: string }) =>
      push({ message: data.message, createdAt: data.createdAt || new Date().toISOString(), type: data.type || "info" });
    const onAdmin = (data: { message: string }) => {
      if (user.role === "admin") push({ message: data.message, createdAt: new Date().toISOString(), type: "warning" });
    };

    socket.on("new_message_notification", onChat);
    socket.on("notification", onNotification);
    socket.on("admin_notification", onAdmin);
    return () => {
      socket.off("new_message_notification", onChat);
      socket.off("notification", onNotification);
      socket.off("admin_notification", onAdmin);
    };
  }, [user, token]);

  if (!user) return null;

  const unread = items.filter((n) => !n.read).length;
  const allHref = user.role === "admin" ? "/admin/notifications" : "/notifications";

  const markAllAsRead = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await apiFetch("/notifications/read-all", { method: "PUT" }, token);
    } catch {
      /* optimistic; next load will resync */
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
        aria-expanded={open}
        className={cn(
          "relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900",
          open && "bg-slate-100 text-slate-900",
        )}
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          className={cn(
            "fixed inset-x-3 top-[4.25rem] z-[100] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-lift)] animate-scale-in sm:absolute sm:inset-x-auto sm:top-auto sm:mt-2 sm:w-96",
            align === "right" ? "sm:right-0 origin-top-right" : "sm:left-0 origin-top-left",
          )}
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
              <p className="text-xs text-slate-500">{unread ? `${unread} unread` : "You're all caught up"}</p>
            </div>
            {unread > 0 && (
              <button onClick={markAllAsRead} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-orange-600 hover:bg-orange-50">
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>
          <div className="max-h-[360px] overflow-y-auto">
            {items.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-10 text-center">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100">
                  <Bell className="h-5 w-5 text-slate-400" />
                </div>
                <p className="text-sm font-medium text-slate-700">No notifications yet</p>
                <p className="text-xs text-slate-500">Updates about your deliveries will show up here.</p>
              </div>
            ) : (
              items.slice(0, 12).map((n) => (
                <div key={n.id} className={cn("flex gap-3 border-b border-slate-50 px-4 py-3 last:border-0", !n.read && "bg-orange-50/40")}>
                  <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-slate-200" : "bg-orange-500")} />
                  <div className="min-w-0">
                    <p className={cn("text-sm leading-snug", n.read ? "text-slate-500" : "text-slate-800")}>{n.message}</p>
                    <p className="mt-1 text-xs text-slate-400">{timeAgo(n.createdAt)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
          <Link href={allHref} onClick={close} className="block border-t border-slate-100 bg-slate-50/60 py-2.5 text-center text-xs font-semibold text-slate-600 hover:text-orange-600">
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
