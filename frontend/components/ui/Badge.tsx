import * as React from "react";
import { cn } from "@/lib/cn";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "success" | "warning" | "error" | "info" | "outline" | "brand";
  dot?: boolean;
}

const variants: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "bg-slate-100 text-slate-700 ring-slate-500/15",
  success: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  warning: "bg-amber-50 text-amber-800 ring-amber-600/20",
  error: "bg-red-50 text-red-700 ring-red-600/20",
  info: "bg-sky-50 text-sky-700 ring-sky-600/20",
  brand: "bg-orange-50 text-orange-700 ring-orange-600/20",
  outline: "bg-white text-slate-600 ring-slate-300",
};

const dots: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "bg-slate-400",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  error: "bg-red-500",
  info: "bg-sky-500",
  brand: "bg-orange-500",
  outline: "bg-slate-400",
};

const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className = "", variant = "default", dot = false, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        variants[variant],
        className,
      )}
      {...props}
    >
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", dots[variant])} />}
      {children}
    </div>
  ),
);
Badge.displayName = "Badge";

/** Maps shipment / order statuses to consistent colours and labels across the app. */
const STATUS_VARIANTS: Record<string, BadgeProps["variant"]> = {
  pending: "warning",
  paid: "info",
  assigned: "info",
  confirmed: "info",
  preparing: "brand",
  picked_up: "brand",
  in_transit: "brand",
  out_for_delivery: "brand",
  delivered: "success",
  completed: "success",
  cancelled: "error",
  failed: "error",
};

export const formatStatus = (status?: string) =>
  (status || "unknown").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

function StatusBadge({ status, className = "" }: { status?: string; className?: string }) {
  return (
    <Badge variant={STATUS_VARIANTS[status || ""] || "default"} dot className={className}>
      {formatStatus(status)}
    </Badge>
  );
}

export { Badge, StatusBadge };
