"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Bell, CheckCheck, CheckCircle2, Info } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState, Skeleton } from "@/components/ui/Feedback";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/cn";

interface Notification {
  id: string;
  message: string;
  read: boolean;
  type?: string;
  createdAt: string;
}

const ICONS = {
  success: { icon: CheckCircle2, cls: "bg-emerald-50 text-emerald-600" },
  warning: { icon: AlertTriangle, cls: "bg-amber-50 text-amber-600" },
  info: { icon: Info, cls: "bg-sky-50 text-sky-600" },
} as const;

export function NotificationsView() {
  const { user, token, loading: sessionLoading } = useSession();
  const router = useRouter();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"all" | "unread">("all");

  useEffect(() => {
    if (sessionLoading) return;
    if (!user) {
      router.push("/login");
      return;
    }
    apiFetch("/notifications", {}, token)
      .then((res) => res.json())
      .then((data) => data.success && setItems(data.notifications || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [sessionLoading, user, token, router]);

  const unread = items.filter((n) => !n.read).length;
  const visible = useMemo(() => (tab === "unread" ? items.filter((n) => !n.read) : items), [items, tab]);

  const markAllRead = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    await apiFetch("/notifications/read-all", { method: "PUT" }, token).catch(() => {});
  };

  const markAsRead = async (id: string) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    await apiFetch(`/notifications/${id}/read`, { method: "PUT" }, token).catch(() => {});
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Notifications</h1>
          <p className="mt-1.5 text-slate-500">{unread ? `You have ${unread} unread notification${unread === 1 ? "" : "s"}.` : "You're all caught up."}</p>
        </div>
        {unread > 0 && (
          <Button variant="outline" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" /> Mark all as read
          </Button>
        )}
      </div>

      <Card className="overflow-hidden">
        <div className="flex gap-1 border-b border-slate-100 px-4">
          {(["all", "unread"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn("relative px-3 py-3 text-sm font-medium capitalize", tab === t ? "text-orange-600" : "text-slate-500 hover:text-slate-900")}
            >
              {t}
              {t === "unread" && unread > 0 && <span className="ml-1.5 rounded-full bg-orange-100 px-1.5 text-xs text-orange-700">{unread}</span>}
              {tab === t && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-orange-600" />}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="divide-y divide-slate-100">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex gap-4 p-5">
                <Skeleton className="h-10 w-10 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={Bell} title={tab === "unread" ? "No unread notifications" : "No notifications yet"} description="Updates about your deliveries and orders will appear here." className="border-0" />
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {visible.map((n) => {
              const { icon: Icon, cls } = ICONS[(n.type as keyof typeof ICONS) || "info"] || ICONS.info;
              return (
                <li key={n.id}>
                  <button
                    onClick={() => !n.read && markAsRead(n.id)}
                    className={cn("flex w-full items-start gap-4 p-5 text-left transition-colors hover:bg-slate-50/70", !n.read && "bg-orange-50/30")}
                  >
                    <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", cls)}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={cn("text-sm leading-relaxed", n.read ? "text-slate-600" : "font-medium text-slate-900")}>{n.message}</p>
                      <p className="mt-1 text-xs text-slate-400">{timeAgo(n.createdAt)}</p>
                    </div>
                    {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-orange-500" aria-label="Unread" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
