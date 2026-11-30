import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "secondary" | "outline" | "ghost" | "link" | "destructive" | "subtle";
  size?: "default" | "sm" | "lg" | "icon" | "icon-sm";
  loading?: boolean;
}

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 " +
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/30 disabled:opacity-50 disabled:pointer-events-none " +
  "active:scale-[0.98] [&_svg]:shrink-0";

const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
  default:
    "bg-orange-600 text-white shadow-[0_1px_2px_rgb(0_0_0/0.08),inset_0_1px_0_rgb(255_255_255/0.15)] hover:bg-orange-700 hover:shadow-[var(--shadow-brand)]",
  secondary: "bg-slate-900 text-white shadow-sm hover:bg-slate-800",
  outline: "border border-slate-200 bg-white text-slate-700 shadow-[var(--shadow-soft)] hover:bg-slate-50 hover:border-slate-300 hover:text-slate-900",
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
  subtle: "bg-orange-50 text-orange-700 hover:bg-orange-100",
  link: "text-orange-600 underline-offset-4 hover:underline px-0 h-auto",
  destructive: "bg-red-600 text-white shadow-sm hover:bg-red-700",
};

const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
  default: "h-10 px-4",
  sm: "h-9 px-3 text-[13px] rounded-lg",
  lg: "h-12 px-6 text-[15px]",
  icon: "h-10 w-10",
  "icon-sm": "h-8 w-8 rounded-lg",
};

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = "", variant = "default", size = "default", loading = false, disabled, children, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(base, variants[variant], variant !== "link" && sizes[size], className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  ),
);
Button.displayName = "Button";

export { Button };
