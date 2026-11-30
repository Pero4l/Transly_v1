"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  PackageSearch,
  Search,
  Send,
  Truck,
  User,
  Utensils,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { NotificationBell } from "./NotificationBell";
import { useSession } from "@/lib/sessionContext";
import { useClickOutside } from "@/lib/useClickOutside";
import { initials } from "@/lib/format";
import { cn } from "@/lib/cn";

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }> };

function navItemsFor(role?: string, loggedIn = false): NavItem[] {
  if (role === "driver") {
    return [
      { href: "/driver", label: "Driver Portal", icon: Truck },
      { href: "/tracking", label: "Track", icon: PackageSearch },
    ];
  }
  if (role === "admin") {
    return [
      { href: "/admin", label: "Admin", icon: LayoutDashboard },
      { href: "/tracking", label: "Track", icon: PackageSearch },
    ];
  }
  const items: NavItem[] = [
    { href: "/request", label: "Send a Package", icon: Send },
    { href: "/food", label: "Order Food", icon: Utensils },
    { href: "/tracking", label: "Track", icon: PackageSearch },
  ];
  if (loggedIn) items.unshift({ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard });
  return items;
}

export function Navbar() {
  const { user, logout } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  // The drawer remembers which path it was opened on, so any navigation closes it
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const closeUserMenu = useCallback(() => setUserMenuOpen(false), []);
  useClickOutside(userMenuRef, closeUserMenu, userMenuOpen);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const mobileOpen = openedOn !== null && openedOn === pathname;

  const items = navItemsFor(user?.role, !!user);
  const isActive = (href: string) => pathname === href || (href !== "/" && pathname?.startsWith(href + "/"));

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    router.push(`/tracking?number=${encodeURIComponent(q)}`);
    setQuery("");
  };

  const profileHref = user?.role === "driver" ? "/driver" : "/profile";
  const notificationsHref = user?.role === "admin" ? "/admin/notifications" : "/notifications";

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full border-b transition-all duration-300",
        scrolled || mobileOpen ? "border-slate-200/80 bg-white/85 backdrop-blur-xl shadow-[0_1px_0_rgb(15_23_42/0.02)]" : "border-transparent bg-white/60 backdrop-blur-md",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex shrink-0 items-center" aria-label="Transly home">
            <Image src="/logo.png" alt="Transly" width={132} height={44} className="h-11 w-auto object-contain" priority />
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive(item.href) ? "bg-orange-50 text-orange-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <form onSubmit={onSearch} className="relative hidden md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Track a package…"
              aria-label="Tracking number"
              className="h-10 w-56 rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:w-64 focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-500/20"
            />
          </form>

          <NotificationBell />

          {!user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Button variant="ghost" size="sm" onClick={() => router.push("/login")}>
                Sign in
              </Button>
              <Button size="sm" onClick={() => router.push("/signup")}>
                Get started
              </Button>
            </div>
          ) : (
            <div className="relative hidden sm:block" ref={userMenuRef}>
              <button
                onClick={() => setUserMenuOpen((o) => !o)}
                aria-expanded={userMenuOpen}
                className="flex items-center gap-2 rounded-xl py-1 pl-1 pr-2 transition-colors hover:bg-slate-100"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-orange-700 text-xs font-bold text-white">
                  {initials(user.name)}
                </span>
                <span className="hidden max-w-[120px] truncate text-sm font-semibold text-slate-700 md:block">{user.name?.split(" ")[0]}</span>
                <ChevronDown className={cn("h-4 w-4 text-slate-400 transition-transform", userMenuOpen && "rotate-180")} />
              </button>
              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 origin-top-right overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[var(--shadow-lift)] animate-scale-in">
                  <div className="px-3 py-2.5">
                    <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  </div>
                  <div className="my-1 h-px bg-slate-100" />
                  <MenuLink href={profileHref} icon={User} onClick={closeUserMenu}>
                    {user.role === "driver" ? "Driver portal" : "Profile & settings"}
                  </MenuLink>
                  <MenuLink href="/chat" icon={MessageCircle} onClick={closeUserMenu}>
                    Support chat
                  </MenuLink>
                  <MenuLink href={notificationsHref} icon={Bell} onClick={closeUserMenu}>
                    Notifications
                  </MenuLink>
                  <div className="my-1 h-px bg-slate-100" />
                  <button
                    onClick={logout}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            onClick={() => setOpenedOn(mobileOpen ? null : pathname)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-100 bg-white lg:hidden animate-fade-in">
          <div className="mx-auto max-w-7xl space-y-1 px-4 pb-6 pt-3">
            <form onSubmit={onSearch} className="relative mb-3 md:hidden">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter tracking number"
                className="field pl-9"
              />
            </form>
            {items.map((item) => (
              <MobileLink key={item.href} href={item.href} icon={item.icon} active={isActive(item.href)}>
                {item.label}
              </MobileLink>
            ))}
            {user && (
              <>
                <MobileLink href={profileHref} icon={User} active={isActive(profileHref)}>
                  {user.role === "driver" ? "Driver portal" : "Profile & settings"}
                </MobileLink>
                <MobileLink href="/chat" icon={MessageCircle} active={isActive("/chat")}>
                  Support chat
                </MobileLink>
                <MobileLink href={notificationsHref} icon={Bell} active={isActive(notificationsHref)}>
                  Notifications
                </MobileLink>
              </>
            )}
            <div className="mt-3 border-t border-slate-100 pt-4">
              {user ? (
                <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-red-600 hover:bg-red-50">
                  <LogOut className="h-5 w-5" /> Sign out
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" onClick={() => router.push("/login")}>Sign in</Button>
                  <Button onClick={() => router.push("/signup")}>Get started</Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function MenuLink({ href, icon: Icon, children, onClick }: { href: string; icon: NavItem["icon"]; children: React.ReactNode; onClick?: () => void }) {
  return (
    <Link href={href} onClick={onClick} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900">
      <Icon className="h-4 w-4 text-slate-400" />
      {children}
    </Link>
  );
}

function MobileLink({ href, icon: Icon, active, children }: { href: string; icon: NavItem["icon"]; active?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors",
        active ? "bg-orange-50 text-orange-700" : "text-slate-700 hover:bg-slate-50",
      )}
    >
      <Icon className={cn("h-5 w-5", active ? "text-orange-600" : "text-slate-400")} />
      {children}
    </Link>
  );
}
