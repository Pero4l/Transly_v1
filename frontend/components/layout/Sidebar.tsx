"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Bell, LayoutDashboard, MessageSquareText, LogOut, Mail, MessageCircle, PackageSearch, Settings, Truck, Users, Utensils } from "lucide-react";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";
import { getSocket } from "@/lib/socket";
import { initials } from "@/lib/format";
import { cn } from "@/lib/cn";

export const ADMIN_NAV = [
  {
    section: "Operations",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard },
      { href: "/admin/shipments", label: "Shipments", icon: PackageSearch },
      { href: "/admin/food", label: "Food menu", icon: Utensils },
      { href: "/admin/chat", label: "Messages", icon: MessageCircle, badge: "messages" as const },
      { href: "/admin/feedback", label: "Reviews & ideas", icon: MessageSquareText },
    ],
  },
  {
    section: "People",
    items: [
      { href: "/admin/customers", label: "Customers", icon: Users },
      { href: "/admin/drivers", label: "Drivers", icon: Truck },
    ],
  },
  {
    section: "System",
    items: [
      { href: "/admin/broadcast", label: "Broadcast", icon: Mail },
      { href: "/admin/notifications", label: "Notifications", icon: Bell },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function useUnreadMessages() {
  const { user, token } = useSession();
  const [count, setCount] = useState(0);
  const pathname = usePathname();

  useEffect(() => {
    if (!user) return;
    apiFetch("/chat/conversations", {}, token)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setCount(data.conversations.reduce((acc: number, c: { unreadCount?: number }) => acc + (c.unreadCount || 0), 0));
      })
      .catch(() => {});

    const socket = getSocket();
    socket.emit("join_personal_room", user.id);
    const onMessage = () => setCount((n) => n + 1);
    socket.on("new_message_notification", onMessage);
    return () => {
      socket.off("new_message_notification", onMessage);
    };
    // Refetch when navigating (e.g. after reading messages)
  }, [user, token, pathname]);

  return count;
}

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const unread = useUnreadMessages();
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname?.startsWith(href));

  return (
    <nav className="space-y-6">
      {ADMIN_NAV.map((group) => (
        <div key={group.section}>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{group.section}</p>
          <div className="space-y-0.5">
            {group.items.map(({ href, label, icon: Icon, ...rest }) => {
              const active = isActive(href);
              const badge = "badge" in rest && rest.badge === "messages" ? unread : 0;
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={onNavigate}
                  className={cn(
                    "group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                    active ? "bg-orange-50 text-orange-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                  )}
                >
                  <Icon className={cn("h-[18px] w-[18px]", active ? "text-orange-600" : "text-slate-400 group-hover:text-slate-600")} />
                  <span className="flex-1">{label}</span>
                  {badge > 0 && <span className="rounded-full bg-orange-600 px-1.5 py-0.5 text-[10px] font-bold text-white">{badge}</span>}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function SidebarUser() {
  const { user, logout } = useSession();
  return (
    <div className="flex items-center gap-3 rounded-xl p-2">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-orange-700 text-xs font-bold text-white">
        {initials(user?.name)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">{user?.name || "Admin"}</p>
        <p className="truncate text-xs text-slate-500">{user?.email}</p>
      </div>
      <button onClick={logout} aria-label="Sign out" title="Sign out" className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600">
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white lg:flex">
      <div className="flex h-16 items-center gap-2 border-b border-slate-100 px-5">
        <Link href="/admin" className="flex items-center gap-2.5">
          <Image src="/logo.png" alt="Transly" width={110} height={36} className="h-10 w-auto object-contain" />
          <span className="rounded-md bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">Admin</span>
        </Link>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-5">
        <SidebarNav />
      </div>
      <div className="border-t border-slate-100 p-3">
        <SidebarUser />
      </div>
    </aside>
  );
}
