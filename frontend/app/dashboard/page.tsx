"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  MessageCircle,
  Package,
  PackagePlus,
  Search,
  Truck,
  Utensils,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { EmptyState, Skeleton, StatCard } from "@/components/ui/Feedback";
import { ShipmentDetails } from "@/components/shipments/ShipmentDetails";
import { SuggestionBox } from "@/components/feedback/SuggestionBox";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";
import { formatNaira, timeAgo } from "@/lib/format";
import { cn } from "@/lib/cn";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Shipment = any;

const FILTERS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "delivered", label: "Delivered" },
  { key: "unpaid", label: "Awaiting payment" },
] as const;
type Filter = (typeof FILTERS)[number]["key"];

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export default function DashboardPage() {
  const { user, token, loading: sessionLoading } = useSession();
  const router = useRouter();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [selected, setSelected] = useState<Shipment>(null);
  const [loading, setLoading] = useState(true);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (sessionLoading) return;
    if (!user) return router.push("/login");
    if (user.role === "admin") return router.push("/admin");
    if (user.role === "driver") return router.push("/driver");

    apiFetch("/shipments", {}, token)
      .then((res) => res.json())
      .then((data) => data.success && setShipments(data.shipments || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [sessionLoading, user, token, router]);

  const openDetails = async (id: string) => {
    setOpeningId(id);
    try {
      const res = await apiFetch(`/shipments/${id}`, {}, token);
      const data = await res.json();
      if (data.success) {
        setSelected(data.shipment);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } finally {
      setOpeningId(null);
    }
  };

  const stats = useMemo(
    () => ({
      active: shipments.filter((s) => ["assigned", "picked_up", "in_transit"].includes(s.status)).length,
      delivered: shipments.filter((s) => s.status === "delivered").length,
      total: shipments.length,
      spent: shipments.filter((s) => s.paymentStatus === "paid").reduce((sum, s) => sum + Number(s.price || 0), 0),
    }),
    [shipments],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shipments.filter((s) => {
      if (filter === "active" && !["pending", "assigned", "picked_up", "in_transit"].includes(s.status)) return false;
      if (filter === "delivered" && s.status !== "delivered") return false;
      if (filter === "unpaid" && s.paymentStatus === "paid") return false;
      if (!q) return true;
      return [s.trackingNumber, s.origin, s.destination, s.receiverName].some((v) => String(v || "").toLowerCase().includes(q));
    });
  }, [shipments, filter, query]);

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:pt-10">
        {selected ? (
          <div className="animate-fade-in">
            <button
              onClick={() => setSelected(null)}
              className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-orange-600"
            >
              <ArrowLeft className="h-4 w-4" /> Back to shipments
            </button>
            <ShipmentDetails shipment={selected} />
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">{greeting()},</p>
                <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{user?.name?.split(" ")[0] || "there"} 👋</h1>
                <p className="mt-1.5 text-slate-500">Here&apos;s what&apos;s happening with your deliveries.</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => router.push("/food")}>
                  <Utensils className="h-4 w-4" /> Order food
                </Button>
                <Button onClick={() => router.push("/request")}>
                  <PackagePlus className="h-4 w-4" /> New shipment
                </Button>
              </div>
            </div>

            {/* Stats */}
            <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[118px] rounded-2xl" />)
              ) : (
                <>
                  <StatCard label="Active deliveries" value={stats.active} icon={Truck} tone="orange" hint="On the move now" />
                  <StatCard label="Delivered" value={stats.delivered} icon={CheckCircle2} tone="emerald" hint="Completed successfully" />
                  <StatCard label="Total shipments" value={stats.total} icon={Package} tone="sky" hint="All time" />
                  <StatCard label="Total spent" value={formatNaira(stats.spent)} icon={Clock} tone="violet" hint="Paid shipments" />
                </>
              )}
            </div>

            {/* List */}
            <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_300px]">
              <Card className="overflow-hidden">
                <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">Your shipments</h2>
                  <div className="relative sm:w-64">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search shipments" className="field h-10 min-h-0 pl-9 text-sm" />
                  </div>
                </div>
                <div className="no-scrollbar flex gap-1 overflow-x-auto border-b border-slate-100 px-5">
                  {FILTERS.map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setFilter(f.key)}
                      className={cn(
                        "relative whitespace-nowrap px-3 py-3 text-sm font-medium transition-colors",
                        filter === f.key ? "text-orange-600" : "text-slate-500 hover:text-slate-900",
                      )}
                    >
                      {f.label}
                      {filter === f.key && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-orange-600" />}
                    </button>
                  ))}
                </div>

                {loading ? (
                  <div className="divide-y divide-slate-100">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="flex items-center gap-4 p-5">
                        <Skeleton className="h-11 w-11 rounded-xl" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-3 w-64" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : visible.length === 0 ? (
                  <div className="p-5">
                    <EmptyState
                      icon={Package}
                      title={shipments.length === 0 ? "No shipments yet" : "Nothing matches"}
                      description={shipments.length === 0 ? "Send your first package and track it here in real time." : "Try a different filter or search term."}
                      action={shipments.length === 0 && <Button onClick={() => router.push("/request")}><PackagePlus className="h-4 w-4" /> Send a package</Button>}
                      className="border-0 bg-transparent"
                    />
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {visible.map((s) => (
                      <li key={s.id}>
                        <button
                          onClick={() => openDetails(s.id)}
                          disabled={openingId === s.id}
                          className="group flex w-full items-center gap-4 p-5 text-left transition-colors hover:bg-slate-50/80"
                        >
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 ring-1 ring-orange-100">
                            <Package className="h-5 w-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-sm font-semibold text-slate-900">{s.trackingNumber}</span>
                              <StatusBadge status={s.status} />
                              {s.paymentStatus !== "paid" && <span className="text-xs font-medium text-amber-600">• Unpaid</span>}
                            </div>
                            <p className="mt-1 truncate text-sm text-slate-500">
                              {s.origin} <span className="mx-1 text-slate-300">→</span> {s.destination}
                            </p>
                          </div>
                          <div className="hidden text-right sm:block">
                            <p className="text-sm font-semibold text-slate-900">{formatNaira(s.price)}</p>
                            <p className="text-xs text-slate-400">{s.createdAt ? timeAgo(s.createdAt) : ""}</p>
                          </div>
                          <ArrowRight className={cn("h-4 w-4 shrink-0 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-orange-600", openingId === s.id && "animate-pulse")} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              {/* Side panel */}
              <div className="space-y-4">
                <div className="relative overflow-hidden rounded-2xl bg-slate-900 p-6 text-white">
                  <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-orange-500/30 blur-2xl" />
                  <Truck className="h-6 w-6 text-orange-400" />
                  <h3 className="mt-4 font-semibold">Need something moved?</h3>
                  <p className="mt-1 text-sm text-slate-400">Book a rider in under a minute with instant pricing.</p>
                  <Button onClick={() => router.push("/request")} className="mt-5 w-full">
                    Send a package
                  </Button>
                </div>
                <Card className="p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                      <MessageCircle className="h-[18px] w-[18px]" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">Questions about a delivery?</h3>
                      <p className="mt-1 text-sm text-slate-500">Our support team is available on live chat.</p>
                      <Button variant="link" className="mt-2 text-sm" onClick={() => router.push("/chat")}>
                        Open support chat →
                      </Button>
                    </div>
                  </div>
                </Card>
                <SuggestionBox />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
