"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/cn";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Driver = any;

/** Driver picker that assigns a pending shipment via the dispatch endpoint. */
export function AssignDriver({
  shipmentId,
  drivers,
  token,
  onAssigned,
  className = "",
}: {
  shipmentId: string;
  drivers: Driver[];
  token: string | null;
  onAssigned: (driverId: string) => void;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  const available = drivers.filter((d) => !d.is_suspended);

  const assign = async (driverId: string) => {
    if (!driverId) return;
    setBusy(true);
    try {
      const res = await apiFetch("/admin/assign-driver", { method: "POST", body: JSON.stringify({ shipmentId, driverId }) }, token);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success !== false) {
        toast.success(`Assigned to ${drivers.find((d) => d.id === driverId)?.name || "driver"}`);
        onAssigned(driverId);
      } else {
        toast.error(data.error || "Couldn't assign driver");
      }
    } catch {
      toast.error("Network error while assigning driver");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cn("relative", className)} onClick={(e) => e.stopPropagation()}>
      <select
        defaultValue=""
        disabled={busy || available.length === 0}
        onChange={(e) => assign(e.target.value)}
        aria-label="Assign driver"
        className="field h-9 min-h-0 cursor-pointer appearance-none py-0 pr-8 text-xs font-medium"
      >
        <option value="" disabled>
          {available.length === 0 ? "No drivers available" : "Assign driver…"}
        </option>
        {available.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400">
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m6 9 6 6 6-6" /></svg>}
      </span>
    </div>
  );
}
