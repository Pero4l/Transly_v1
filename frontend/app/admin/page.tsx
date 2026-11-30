"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Banknote, CheckCircle2, Clock, Package, Truck, Users } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { EmptyState, PageHeader, Skeleton, StatCard } from "@/components/ui/Feedback";
import { AssignDriver } from "@/components/admin/AssignDriver";
import { Avatar } from "@/components/admin/Table";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";
import { formatNaira, timeAgo } from "@/lib/format";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;

export default function AdminDashboardPage() {
  const { user, token } = useSession();
  const [shipments, setShipments] = useState<Row[]>([]);
  const [users, setUsers] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [shipRes, userRes] = await Promise.all([apiFetch("/admin/shipments", {}, token), apiFetch("/admin/users", {}, token)]);
      const [shipData, userData] = await Promise.all([shipRes.json(), userRes.json()]);
      if (shipData.success) setShipments(shipData.shipments || []);
      if (userData.success) setUsers(userData.users || []);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const drivers = useMemo(() => users.filter((u) => u.role === "driver"), [users]);
  const driverName = (id?: string) => drivers.find((d) => d.id === id)?.name;

  const stats = useMemo(() => {
    const paid = shipments.filter((s) => s.paymentStatus === "paid");
    const today = new Date().toDateString();
    return {
      revenue: paid.reduce((sum, s) => sum + Number(s.price || 0), 0),
      pending: shipments.filter((s) => s.status === "pending").length,
      active: shipments.filter((s) => ["assigned", "picked_up", "in_transit"].includes(s.status)).length,
      delivered: shipments.filter((s) => s.status === "delivered").length,
      today: shipments.filter((s) => s.createdAt && new Date(s.createdAt).toDateString() === today).length,
      customers: users.filter((u) => u.role === "customer").length,
    };
  }, [shipments, users]);

  const queue = shipments.filter((s) => s.status === "pending");
  const recent = [...shipments].sort((a, b) => +new Date(b.updatedAt || 0) - +new Date(a.updatedAt || 0)).slice(0, 6);

  const markAssigned = (shipmentId: string, driverId: string) =>
    setShipments((prev) => prev.map((s) => (s.id === shipmentId ? { ...s, status: "assigned", driverId } : s)));

  return (
    <>
      <PageHeader
        title={`Welcome back, ${user?.name?.split(" ")[0] || "Admin"}`}
        description="Here's what's happening across the Transly network today."
      />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[118px] rounded-2xl" />)
        ) : (
          <>
            <StatCard label="Revenue (paid)" value={formatNaira(stats.revenue)} icon={Banknote} tone="emerald" hint={`${shipments.filter((s) => s.paymentStatus === "paid").length} paid shipments`} />
            <StatCard label="Awaiting dispatch" value={stats.pending} icon={Clock} tone="amber" hint="Need a driver" />
            <StatCard label="In progress" value={stats.active} icon={Truck} tone="orange" hint={`${stats.delivered} delivered all time`} />
            <StatCard label="Customers" value={stats.customers} icon={Users} tone="sky" hint={`${drivers.length} drivers · ${stats.today} new shipments today`} />
          </>
        )}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        {/* Dispatch queue */}
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">Dispatch queue</h2>
              <p className="text-xs text-slate-500">Pending shipments waiting for a driver</p>
            </div>
            <Link href="/admin/shipments" className="inline-flex items-center gap-1 text-sm font-semibold text-orange-600 hover:text-orange-700">
              All shipments <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14" />)}
            </div>
          ) : queue.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={CheckCircle2} title="Queue is clear" description="Every shipment has a driver. Nice work." className="border-0" />
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {queue.slice(0, 8).map((s) => (
                <li key={s.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-slate-900">{s.trackingNumber}</span>
                      <span className={s.paymentStatus === "paid" ? "text-xs font-medium text-emerald-600" : "text-xs font-medium text-amber-600"}>
                        {s.paymentStatus === "paid" ? "● Paid" : "● Unpaid"}
                      </span>
                      <span className="text-xs text-slate-400">{s.createdAt ? timeAgo(s.createdAt) : ""}</span>
                    </div>
                    <p className="mt-0.5 truncate text-sm text-slate-500">
                      {s.origin} <span className="text-slate-300">→</span> {s.destination}
                    </p>
                  </div>
                  <AssignDriver shipmentId={s.id} drivers={drivers} token={token} onAssigned={(d) => markAssigned(s.id, d)} className="sm:w-48" />
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Recent activity */}
        <Card className="overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Recent activity</h2>
            <p className="text-xs text-slate-500">Latest shipment updates</p>
          </div>
          {loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10" />)}
            </div>
          ) : recent.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={Package} title="No shipments yet" className="border-0" />
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recent.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                    <Package className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-sm font-semibold text-slate-900">{s.trackingNumber}</p>
                    <p className="truncate text-xs text-slate-500">{driverName(s.driverId) ? `Driver: ${driverName(s.driverId)}` : "Unassigned"} · {s.updatedAt ? timeAgo(s.updatedAt) : ""}</p>
                  </div>
                  <StatusBadge status={s.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Fleet snapshot */}
      <Card className="mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Fleet</h2>
          <Link href="/admin/drivers" className="inline-flex items-center gap-1 text-sm font-semibold text-orange-600 hover:text-orange-700">
            Manage drivers <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {loading ? (
          <div className="p-5"><Skeleton className="h-16" /></div>
        ) : drivers.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={Truck} title="No drivers yet" description="Register drivers so you can dispatch shipments." action={<Link href="/admin/drivers" className="text-sm font-semibold text-orange-600">Register a driver →</Link>} className="border-0" />
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3">
            {drivers.slice(0, 6).map((d) => {
              const activeJobs = shipments.filter((s) => s.driverId === d.id && ["assigned", "picked_up", "in_transit"].includes(s.status)).length;
              return (
                <div key={d.id} className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 sm:border-r">
                  <Avatar name={d.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{d.name}</p>
                    <p className="text-xs text-slate-500">{d.is_suspended ? "Suspended" : activeJobs ? `${activeJobs} active job${activeJobs > 1 ? "s" : ""}` : "Available"}</p>
                  </div>
                  <span className={d.is_suspended ? "h-2 w-2 rounded-full bg-slate-300" : activeJobs ? "h-2 w-2 rounded-full bg-orange-500" : "h-2 w-2 rounded-full bg-emerald-500"} />
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </>
  );
}
