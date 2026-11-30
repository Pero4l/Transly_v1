"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, ChevronRight, Download, Package } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/Feedback";
import { ShipmentDetails } from "@/components/shipments/ShipmentDetails";
import { AssignDriver } from "@/components/admin/AssignDriver";
import { SearchInput, Table, Tabs, Td, Th, THead, Tr } from "@/components/admin/Table";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";
import { downloadCsv } from "@/lib/csv";
import { formatNaira, formatDateTime } from "@/lib/format";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;
type Filter = "all" | "pending" | "active" | "delivered" | "unpaid";

export default function AdminShipmentsPage() {
  const { token } = useSession();
  const [shipments, setShipments] = useState<Row[]>([]);
  const [drivers, setDrivers] = useState<Row[]>([]);
  const [selected, setSelected] = useState<Row>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const load = useCallback(async () => {
    try {
      const [sRes, dRes] = await Promise.all([apiFetch("/admin/shipments", {}, token), apiFetch("/admin/drivers", {}, token)]);
      const [sData, dData] = await Promise.all([sRes.json(), dRes.json()]);
      if (sData.success) setShipments(sData.shipments || []);
      else toast.error(sData.error || "Couldn't load shipments");
      if (dData.success) setDrivers(dData.drivers || []);
    } catch {
      toast.error("Network error while loading shipments");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const driverName = (id?: string) => drivers.find((d) => d.id === id)?.name;

  const counts = useMemo(
    () => ({
      all: shipments.length,
      pending: shipments.filter((s) => s.status === "pending").length,
      active: shipments.filter((s) => ["assigned", "picked_up", "in_transit"].includes(s.status)).length,
      delivered: shipments.filter((s) => s.status === "delivered").length,
      unpaid: shipments.filter((s) => s.paymentStatus !== "paid").length,
    }),
    [shipments],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shipments
      .filter((s) => {
        if (filter === "pending" && s.status !== "pending") return false;
        if (filter === "active" && !["assigned", "picked_up", "in_transit"].includes(s.status)) return false;
        if (filter === "delivered" && s.status !== "delivered") return false;
        if (filter === "unpaid" && s.paymentStatus === "paid") return false;
        if (!q) return true;
        return [s.trackingNumber, s.origin, s.destination, s.senderName, s.receiverName, s.status].some((v) => String(v || "").toLowerCase().includes(q));
      })
      .sort((a, b) => +new Date(b.createdAt || 0) - +new Date(a.createdAt || 0));
  }, [shipments, filter, query]);

  const openDetails = async (id: string) => {
    try {
      const res = await apiFetch(`/shipments/${id}`, {}, token);
      const data = await res.json();
      if (data.success) setSelected(data.shipment);
      else toast.error(data.error || "Couldn't load shipment");
    } catch {
      toast.error("Network error");
    }
  };

  const markAssigned = (shipmentId: string, driverId: string) => {
    const driver = drivers.find((d) => d.id === driverId);
    setShipments((prev) => prev.map((s) => (s.id === shipmentId ? { ...s, status: "assigned", driverId } : s)));
    setSelected((prev: Row) => (prev && prev.id === shipmentId ? { ...prev, status: "assigned", driverId, driver } : prev));
  };

  const exportCsv = () =>
    downloadCsv(
      `transly-shipments-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Tracking", "Status", "Payment", "Price", "Origin", "Destination", "Sender", "Receiver", "Driver", "Created"],
      visible.map((s) => [s.trackingNumber, s.status, s.paymentStatus, s.price, s.origin, s.destination, s.senderName, s.receiverName, driverName(s.driverId) || "", s.createdAt]),
    );

  if (selected) {
    return (
      <div className="animate-fade-in">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <button onClick={() => setSelected(null)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-orange-600">
            <ArrowLeft className="h-4 w-4" /> All shipments
          </button>
          {selected.status === "pending" && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-500">Dispatch:</span>
              <AssignDriver shipmentId={selected.id} drivers={drivers} token={token} onAssigned={(d) => markAssigned(selected.id, d)} className="w-56" />
            </div>
          )}
        </div>
        <ShipmentDetails shipment={selected} />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Shipments"
        description="Track, filter and dispatch every delivery on the platform."
        actions={
          <Button variant="outline" onClick={exportCsv} disabled={visible.length === 0}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <Tabs<Filter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All", count: counts.all },
              { value: "pending", label: "Pending", count: counts.pending },
              { value: "active", label: "In progress", count: counts.active },
              { value: "delivered", label: "Delivered", count: counts.delivered },
              { value: "unpaid", label: "Unpaid", count: counts.unpaid },
            ]}
          />
          <SearchInput value={query} onChange={setQuery} placeholder="Search tracking, address, name…" className="lg:w-72" />
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12" />)}
          </div>
        ) : visible.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={Package} title="No shipments found" description="Try another filter or search term." className="border-0" />
          </div>
        ) : (
          <Table>
            <THead>
              <Th>Shipment</Th>
              <Th className="hidden md:table-cell">Route</Th>
              <Th>Status</Th>
              <Th className="hidden lg:table-cell">Driver</Th>
              <Th className="text-right">Amount</Th>
              <Th />
            </THead>
            <tbody>
              {visible.map((s) => (
                <Tr key={s.id} onClick={() => openDetails(s.id)}>
                  <Td>
                    <p className="font-mono font-semibold text-slate-900">{s.trackingNumber}</p>
                    <p className="text-xs text-slate-500">{s.createdAt ? formatDateTime(s.createdAt) : ""}</p>
                  </Td>
                  <Td className="hidden max-w-xs md:table-cell">
                    <p className="truncate text-slate-700">{s.origin}</p>
                    <p className="truncate text-xs text-slate-500">→ {s.destination}</p>
                  </Td>
                  <Td>
                    <StatusBadge status={s.status} />
                  </Td>
                  <Td className="hidden lg:table-cell">
                    {s.status === "pending" ? (
                      <AssignDriver shipmentId={s.id} drivers={drivers} token={token} onAssigned={(d) => markAssigned(s.id, d)} className="w-44" />
                    ) : (
                      <span className="text-slate-700">{driverName(s.driverId) || <span className="text-slate-400">—</span>}</span>
                    )}
                  </Td>
                  <Td className="text-right">
                    <p className="font-semibold text-slate-900">{formatNaira(s.price)}</p>
                    <p className={s.paymentStatus === "paid" ? "text-xs text-emerald-600" : "text-xs text-amber-600"}>{s.paymentStatus === "paid" ? "Paid" : "Unpaid"}</p>
                  </Td>
                  <Td className="w-8 text-slate-300">
                    <ChevronRight className="h-4 w-4" />
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
        {!loading && visible.length > 0 && (
          <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            Showing {visible.length} of {shipments.length} shipments
          </div>
        )}
      </Card>
    </>
  );
}
