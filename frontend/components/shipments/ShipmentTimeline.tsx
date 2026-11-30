import { Check, CircleDot, Clock, Package, Truck, UserCheck } from "lucide-react";
import { cn } from "@/lib/cn";

export const SHIPMENT_STEPS = [
  { key: "pending", label: "Order placed", icon: Clock },
  { key: "assigned", label: "Rider assigned", icon: UserCheck },
  { key: "picked_up", label: "Picked up", icon: Package },
  { key: "in_transit", label: "In transit", icon: Truck },
  { key: "delivered", label: "Delivered", icon: CircleDot },
] as const;

export const stepIndex = (status?: string) => Math.max(0, SHIPMENT_STEPS.findIndex((s) => s.key === status));

/** Horizontal (md+) / vertical (mobile) progress tracker for a shipment's status. */
export function ShipmentTimeline({ status, className = "" }: { status?: string; className?: string }) {
  const current = stepIndex(status);
  const done = status === "delivered";
  const pct = (current / (SHIPMENT_STEPS.length - 1)) * 100;

  return (
    <div className={className}>
      {/* Desktop: horizontal */}
      <div className="relative hidden md:block">
        <div className="absolute left-5 right-5 top-5 h-0.5 rounded-full bg-slate-200" />
        <div
          className="absolute left-5 top-5 h-0.5 rounded-full bg-gradient-to-r from-orange-500 to-orange-600 transition-all duration-700"
          style={{ width: `calc((100% - 2.5rem) * ${pct / 100})` }}
        />
        <ol className="relative flex justify-between">
          {SHIPMENT_STEPS.map((step, i) => {
            const complete = i < current || done;
            const active = i === current && !done;
            const Icon = step.icon;
            return (
              <li key={step.key} className="flex w-20 flex-col items-center text-center">
                <span
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-full ring-4 ring-white transition-colors",
                    complete && "bg-orange-600 text-white",
                    active && "bg-white text-orange-600 ring-orange-100 border-2 border-orange-600",
                    !complete && !active && "bg-slate-100 text-slate-400",
                  )}
                >
                  {complete ? <Check className="h-5 w-5" /> : <Icon className="h-[18px] w-[18px]" />}
                </span>
                <span className={cn("mt-2.5 text-xs font-semibold", complete || active ? "text-slate-900" : "text-slate-400")}>{step.label}</span>
                {active && <span className="mt-0.5 text-[11px] font-medium text-orange-600">Current</span>}
              </li>
            );
          })}
        </ol>
      </div>

      {/* Mobile: vertical */}
      <ol className="space-y-0 md:hidden">
        {SHIPMENT_STEPS.map((step, i) => {
          const complete = i < current || done;
          const active = i === current && !done;
          const Icon = step.icon;
          const last = i === SHIPMENT_STEPS.length - 1;
          return (
            <li key={step.key} className="relative flex gap-4 pb-6 last:pb-0">
              {!last && <span className={cn("absolute left-[17px] top-9 h-[calc(100%-2.25rem)] w-0.5", complete ? "bg-orange-500" : "bg-slate-200")} />}
              <span
                className={cn(
                  "relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                  complete && "bg-orange-600 text-white",
                  active && "border-2 border-orange-600 bg-white text-orange-600",
                  !complete && !active && "bg-slate-100 text-slate-400",
                )}
              >
                {complete ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
              </span>
              <div className="pt-1.5">
                <p className={cn("text-sm font-semibold", complete || active ? "text-slate-900" : "text-slate-400")}>{step.label}</p>
                {active && <p className="text-xs font-medium text-orange-600">In progress</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Compact origin → destination block used in lists and detail views. */
export function RouteSummary({ origin, destination, className = "" }: { origin: string; destination: string; className?: string }) {
  return (
    <div className={cn("relative space-y-3 pl-6", className)}>
      <span className="absolute left-[5px] top-[9px] h-[calc(100%-18px)] w-px border-l-2 border-dashed border-slate-200" />
      <div className="relative">
        <span className="absolute -left-6 top-1 h-3 w-3 rounded-full border-2 border-slate-400 bg-white" />
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Pickup</p>
        <p className="text-sm font-medium text-slate-900">{origin}</p>
      </div>
      <div className="relative">
        <span className="absolute -left-6 top-1 h-3 w-3 rounded-full bg-orange-600 ring-4 ring-orange-100" />
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Drop-off</p>
        <p className="text-sm font-medium text-slate-900">{destination}</p>
      </div>
    </div>
  );
}
