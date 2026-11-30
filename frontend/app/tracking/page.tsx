"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, PackageSearch, Search } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Feedback";
import { ShipmentTimeline, RouteSummary } from "@/components/shipments/ShipmentTimeline";
import { apiFetch } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

function TrackingContent() {
  const params = useSearchParams();
  const router = useRouter();
  const initial = params.get("number") || "";
  const [trackingNumber, setTrackingNumber] = useState(initial);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [shipment, setShipment] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const lookup = useCallback(async (raw: string) => {
    const number = raw.trim();
    if (!number) return;
    setLoading(true);
    setError("");
    setShipment(null);
    try {
      const res = await apiFetch(`/shipments/track/${encodeURIComponent(number)}`);
      const data = await res.json();
      if (data.success) setShipment(data.shipment);
      else setError(data.error || "We couldn't find a shipment with that tracking number.");
    } catch {
      setError("We couldn't reach the tracking service. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initial) {
      setTrackingNumber(initial);
      lookup(initial);
    }
  }, [initial, lookup]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = trackingNumber.trim();
    if (!q) return;
    // Keep the URL shareable; the effect above performs the lookup
    if (q === initial) lookup(q);
    else router.replace(`/tracking?number=${encodeURIComponent(q)}`);
  };

  return (
    <>
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-white">
        <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_70%_80%_at_50%_0%,black,transparent)]" />
        <div className="relative mx-auto max-w-3xl px-4 py-14 text-center sm:py-20">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 ring-1 ring-orange-100">
            <PackageSearch className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Track your package</h1>
          <p className="mt-3 text-slate-500">Enter the tracking number from your confirmation to see live status.</p>
          <form onSubmit={onSubmit} className="mx-auto mt-8 flex max-w-xl flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-[var(--shadow-card)] sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="e.g. TRK-123456"
                aria-label="Tracking number"
                className="h-12 w-full rounded-xl bg-transparent pl-9 pr-3 font-mono text-[15px] uppercase tracking-wide text-slate-900 placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400"
              />
            </div>
            <Button type="submit" size="lg" loading={loading} className="h-12 px-8">
              {loading ? "Searching…" : "Track"}
            </Button>
          </form>
        </div>
      </section>

      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        {loading && (
          <Card className="space-y-6 p-6">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-24 w-full" />
          </Card>
        )}

        {error && !loading && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 animate-fade-up">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
            <div>
              <p className="font-semibold text-red-800">Shipment not found</p>
              <p className="text-sm text-red-700">{error} Double-check the number and try again.</p>
            </div>
          </div>
        )}

        {shipment && !loading && (
          <Card className="overflow-hidden animate-fade-up">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Tracking number</p>
                <p className="mt-1 font-mono text-xl font-bold text-slate-900">{shipment.trackingNumber}</p>
              </div>
              <div className="sm:text-right">
                <StatusBadge status={shipment.status} />
                {shipment.updatedAt && <p className="mt-1.5 text-xs text-slate-500">Updated {formatDateTime(shipment.updatedAt)}</p>}
              </div>
            </div>
            <div className="border-b border-slate-100 p-6">
              <ShipmentTimeline status={shipment.status} />
            </div>
            <div className="p-6">
              <RouteSummary origin={shipment.origin} destination={shipment.destination} />
            </div>
          </Card>
        )}

        {!shipment && !loading && !error && (
          <p className="text-center text-sm text-slate-400">Your shipment&apos;s progress will appear here.</p>
        )}
      </div>
    </>
  );
}

export default function TrackingPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <Suspense fallback={null}>
        <TrackingContent />
      </Suspense>
    </div>
  );
}
