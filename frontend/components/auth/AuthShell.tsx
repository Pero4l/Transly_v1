import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, MapPin, ShieldCheck, Zap } from "lucide-react";

const points = [
  { icon: Zap, title: "Same-day across Jos", text: "Bikers matched to your pickup in minutes." },
  { icon: MapPin, title: "Live tracking", text: "Follow every package from pickup to doorstep." },
  { icon: ShieldCheck, title: "Verified riders", text: "Background-checked riders handle every delivery." },
];

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1fr_minmax(0,560px)] xl:grid-cols-[1fr_minmax(0,640px)]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-slate-950 text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute -left-40 -top-40 h-[480px] w-[480px] rounded-full bg-orange-600/30 blur-[120px]" />
        <div className="pointer-events-none absolute -bottom-32 right-0 h-[360px] w-[360px] rounded-full bg-orange-500/20 blur-[100px]" />
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.15] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />

        <Link href="/" className="relative z-10 inline-flex w-fit items-center rounded-xl bg-white px-3 py-2">
          <Image src="/logo.png" alt="Transly" width={120} height={40} className="h-8 w-auto object-contain" priority />
        </Link>

        <div className="relative z-10 max-w-md">
          <h2 className="text-4xl font-bold leading-[1.1] tracking-tight text-balance">
            Deliveries across Jos, <span className="text-orange-400">handled.</span>
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-400">
            Packages and food, picked up and delivered with live updates at every step.
          </p>
          <ul className="mt-10 space-y-5">
            {points.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 ring-1 ring-white/10">
                  <Icon className="h-5 w-5 text-orange-400" />
                </div>
                <div>
                  <p className="font-semibold">{title}</p>
                  <p className="text-sm text-slate-400">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-sm text-slate-500">
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          Trusted by businesses and residents across Plateau State
        </div>
      </aside>

      {/* Form panel */}
      <main className="flex flex-col px-5 py-8 sm:px-10">
        <Link href="/" className="mb-10 lg:hidden">
          <Image src="/logo.png" alt="Transly" width={120} height={40} className="h-9 w-auto object-contain" priority />
        </Link>
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center animate-fade-up">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="mt-2 text-[15px] text-slate-500">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-center text-sm text-slate-500">{footer}</div>}
        </div>
        <p className="mt-10 text-center text-xs text-slate-400">© {new Date().getFullYear()} Transly Logistics</p>
      </main>
    </div>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
      {message}
    </div>
  );
}
