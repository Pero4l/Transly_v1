"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Navigation, Package, PackageCheck, Phone, Route, Truck } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { EmptyState, Skeleton, StatCard } from "@/components/ui/Feedback";
import { RouteSummary, ShipmentTimeline } from "@/components/shipments/ShipmentTimeline";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";
import { timeAgo } from "@/lib/format";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Shipment = any;

const NEXT_ACTION: Record<string, { to: string; label: string; icon: typeof Package }> = {
  assigned: { to: "picked_up", label: "Confirm pickup", icon: Package },
  picked_up: { to: "in_transit", label: "Start delivery", icon: Navigation },
  in_transit: { to: "delivered", label: "Mark delivered", icon: PackageCheck },
};

/** Navigate to the exact pin when we have one; fall back to the address text for older shipments. */
const directionsUrl = (address: string, lat?: number | null, lng?: number | null) => {
  const hasPin = lat != null && lng != null && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));
  const destination = hasPin ? `${lat},${lng}` : address;
  return `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${encodeURIComponent(destination)}`;
};

export default function DriverDashboardPage() {
  const { user, token, loading: sessionLoading } = useSession();
  const router = useRouter();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/shipments", {}, token);
      const data = await res.json();
      if (data.success) setShipments(data.shipments || []);
    } catch {
      toast.error("Couldn't load your deliveries.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (sessionLoading) return;
    if (!user) return router.push("/login");
    if (user.role !== "driver") return router.push(user.role === "admin" ? "/admin" : "/dashboard");
    load();
  }, [sessionLoading, user, router, load]);

  const updateStatus = async (id: string, status: string) => {
    setUpdatingId(id);
    try {
      const res = await apiFetch(`/shipments/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) }, token);
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success(status === "delivered" ? "Delivery completed — great job!" : "Status updated");
        setShipments((prev) => prev.map((s) => (s.id === id ? { ...s, status, updatedAt: new Date().toISOString() } : s)));
      } else {
        toast.error(data.error || "Update failed");
      }
    } catch {
      toast.error("Network error while updating status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const active = shipments.filter((s) => ["assigned", "picked_up", "in_transit"].includes(s.status));
  const completed = shipments.filter((s) => s.status === "delivered");

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <Navbar />
      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:pt-10">
        <div className="mb-8 flex flex-col gap-1">
          <p className="eyebrow">Driver portal</p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Hi {user?.name?.split(" ")[0] || "there"}, ready to roll?</h1>
          <p className="text-slate-500">Your assigned deliveries update in real time.</p>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <StatCard label="Active deliveries" value={loading ? "–" : active.length} icon={Truck} tone="orange" />
          <StatCard label="Completed" value={loading ? "–" : completed.length} icon={CheckCircle2} tone="emerald" />
          <StatCard label="Total assigned" value={loading ? "–" : shipments.length} icon={Route} tone="sky" className="col-span-2 md:col-span-1" />
        </div>

        <h2 className="mb-4 mt-10 text-lg font-semibold text-slate-900">Active deliveries</h2>
        {loading ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-80 rounded-2xl" />
            <Skeleton className="h-80 rounded-2xl" />
          </div>
        ) : active.length === 0 ? (
          <EmptyState icon={Truck} title="No active deliveries" description="New assignments will appear here as soon as dispatch assigns them to you." />
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {active.map((s) => {
              const action = NEXT_ACTION[s.status];
              const dropoff = s.receiverAddress || s.destination;
              const target = s.status === "assigned" ? s.origin : dropoff;
              return (
                <Card key={s.id} className="flex flex-col overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <div>
                      <p className="font-mono text-sm font-bold text-slate-900">{s.trackingNumber}</p>
                      <p className="text-xs text-slate-500">Assigned {s.updatedAt ? timeAgo(s.updatedAt) : ""}</p>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                  <div className="space-y-5 p-6">
                    <ShipmentTimeline status={s.status} className="[&_ol]:md:gap-0" />
                    <RouteSummary origin={s.origin} destination={dropoff} />
                    <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm">
                      <div>
                        <p className="text-xs text-slate-500">Receiver</p>
                        <p className="font-medium text-slate-900">{s.receiverName || "—"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Package</p>
                        <p className="font-medium text-slate-900">{s.productType || "Standard"}</p>
                      </div>
                      {s.description && <p className="col-span-2 text-xs leading-relaxed text-slate-500">{s.description}</p>}
                    </div>
                  </div>
                  <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50/50 p-4">
                    <a href={s.status === "assigned" ? directionsUrl(target, s.originLat, s.originLng) : directionsUrl(target, s.destLat, s.destLng)} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                      <Navigation className="h-4 w-4" /> Directions
                    </a>
                    {(s.status === "assigned" ? s.senderPhone : s.receiverPhone) && (
                      <a href={`tel:${s.status === "assigned" ? s.senderPhone : s.receiverPhone}`} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                        <Phone className="h-4 w-4" /> Call {s.status === "assigned" ? "sender" : "receiver"}
                      </a>
                    )}
                    {action && (
                      <Button className="w-full" onClick={() => updateStatus(s.id, action.to)} loading={updatingId === s.id} disabled={!!updatingId && updatingId !== s.id}>
                        {updatingId !== s.id && <action.icon className="h-4 w-4" />} {action.label}
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {completed.length > 0 && (
          <>
            <h2 className="mb-4 mt-12 text-lg font-semibold text-slate-900">Completed</h2>
            <Card className="divide-y divide-slate-100">
              {completed.map((s) => (
                <div key={s.id} className="flex items-center gap-4 px-5 py-4">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <CheckCircle2 className="h-[18px] w-[18px]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-sm font-semibold text-slate-900">{s.trackingNumber}</p>
                    <p className="truncate text-xs text-slate-500">{s.origin} → {s.destination}</p>
                  </div>
                  <span className="hidden text-xs text-slate-400 sm:block">{s.updatedAt ? timeAgo(s.updatedAt) : ""}</span>
                  <StatusBadge status={s.status} />
                </div>
              ))}
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
