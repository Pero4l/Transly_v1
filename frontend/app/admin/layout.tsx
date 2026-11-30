"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ExternalLink, Menu, X } from "lucide-react";
import { Sidebar, SidebarNav, SidebarUser, ADMIN_NAV } from "@/components/layout/Sidebar";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { Spinner } from "@/components/ui/Feedback";
import { useSession } from "@/lib/sessionContext";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const drawerOpen = openedOn !== null && openedOn === pathname;
  const setDrawerOpen = (open: boolean) => setOpenedOn(open ? pathname : null);

  useEffect(() => {
    if (!loading && (!user || user.role !== "admin")) router.push(user ? "/dashboard" : "/login");
  }, [loading, user, router]);

  const current = ADMIN_NAV.flatMap((g) => g.items).find((i) => (i.href === "/admin" ? pathname === "/admin" : pathname?.startsWith(i.href)));

  if (loading || !user || user.role !== "admin") return <Spinner className="min-h-screen" label="Loading admin…" />;

  return (
    <div className="flex h-screen bg-slate-50">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <button onClick={() => setDrawerOpen(true)} aria-label="Open navigation" className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 lg:hidden">
              <Menu className="h-5 w-5" />
            </button>
            <Link href="/admin" className="lg:hidden">
              <Image src="/logo.png" alt="Transly" width={100} height={32} className="h-9 w-auto object-contain" />
            </Link>
            <div className="hidden items-center gap-2 text-sm lg:flex">
              <span className="text-slate-400">Admin</span>
              <span className="text-slate-300">/</span>
              <span className="font-semibold text-slate-900">{current?.label || "Overview"}</span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Link href="/" className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 sm:flex">
              View site <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <NotificationBell />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-8">{children}</div>
        </main>
      </div>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px] animate-fade-in" onClick={() => setDrawerOpen(false)} />
          <div className="relative flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl animate-fade-in">
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
              <Image src="/logo.png" alt="Transly" width={100} height={32} className="h-9 w-auto object-contain" />
              <button onClick={() => setDrawerOpen(false)} aria-label="Close navigation" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-5">
              <SidebarNav onNavigate={() => setDrawerOpen(false)} />
            </div>
            <div className="border-t border-slate-100 p-3">
              <SidebarUser />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
