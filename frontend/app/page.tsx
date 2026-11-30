"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bike,
  CheckCircle2,
  Clock,
  Headphones,
  MapPin,
  Package,
  Receipt,
  Search,
  ShieldCheck,
  Star,
  Truck,
  Utensils,
  Zap,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";
import { apiFetch } from "@/lib/api";

const compact = (n: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);

const services = [
  {
    icon: Package,
    title: "Package delivery",
    text: "Documents, parcels and everyday items — picked up from any address in Jos and delivered same-day.",
    href: "/request",
    cta: "Send a package",
  },
  {
    icon: Bike,
    title: "Last-mile dispatch",
    text: "Hyper-local delivery from Terminus to every corner of Jos, typically in under 45 minutes.",
    href: "/request",
    cta: "Book a rider",
  },
  {
    icon: Utensils,
    title: "Transly Food",
    text: "Fresh meals from our kitchen to your doorstep — hot, fast, and paid for securely online.",
    href: "/food",
    cta: "Browse the menu",
    featured: true,
  },
];

const steps = [
  { icon: MapPin, title: "Set pickup & drop-off", text: "Pin both locations on the map and see your price instantly." },
  { icon: Bike, title: "We match a rider", text: "The nearest verified rider is assigned to your delivery." },
  { icon: CheckCircle2, title: "Track to the door", text: "Follow the package live until it's safely delivered." },
];

const benefits = [
  { icon: MapPin, title: "Local experts", text: "Our riders know every street in Jos, so there are no wasted detours." },
  { icon: ShieldCheck, title: "Verified riders", text: "Every rider is background-checked and every delivery is tracked." },
  { icon: Receipt, title: "Transparent pricing", text: "No hidden fees. See your exact price before you book." },
  { icon: Headphones, title: "Real support", text: "A local team on live chat whenever you need help." },
];

export default function Home() {
  const router = useRouter();
  const [counts, setCounts] = useState<{ users: number; shipments: number } | null>(null);
  const [trackingNumber, setTrackingNumber] = useState("");

  useEffect(() => {
    apiFetch("/counts")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setCounts({ users: Number(data.allUsers) || 0, shipments: Number(data.allShipment) || 0 });
      })
      .catch(() => {});
  }, []);

  const onTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const q = trackingNumber.trim();
    router.push(q ? `/tracking?number=${encodeURIComponent(q)}` : "/tracking");
  };

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* ───────── Hero ───────── */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_80%_60%_at_50%_0%,black,transparent)]" />
        <div className="pointer-events-none absolute -top-32 right-[-10%] h-[520px] w-[520px] rounded-full bg-orange-400/20 blur-[120px]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:pb-28 lg:pt-20">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-500 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-orange-500" />
              </span>
              Riders online across Jos now
            </span>

            <h1 className="mt-6 text-5xl font-extrabold leading-[1.02] tracking-tight text-slate-900 text-balance sm:text-6xl lg:text-7xl">
              Deliveries that <span className="bg-gradient-to-r from-orange-500 to-orange-700 bg-clip-text text-transparent">move Jos.</span>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
              The most reliable delivery network in Plateau State. From any pickup to any drop-off in Jos, we handle
              your packages and food with professional care — and you can watch every step.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" onClick={() => router.push("/request")} className="group h-13 px-7">
                Send a package
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => router.push("/food")} className="h-13 px-7">
                <Utensils className="h-4 w-4" /> Order food
              </Button>
            </div>

            {/* Quick track */}
            <form onSubmit={onTrack} className="mt-8 flex max-w-md items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[var(--shadow-card)]">
              <Search className="ml-2.5 h-4 w-4 shrink-0 text-slate-400" />
              <input
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="Have a tracking number?"
                aria-label="Tracking number"
                className="h-10 min-w-0 flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400"
              />
              <Button type="submit" variant="secondary" size="sm" className="h-10 px-4">
                Track
              </Button>
            </form>

            <div className="mt-10 flex items-center gap-4">
              <div className="flex -space-x-2.5">
                {[
                  "photo-1507003211169-0a1dd7228f2d",
                  "photo-1494790108377-be9c29b29330",
                  "photo-1500648767791-00dcc994a43e",
                  "photo-1438761681033-6461ffad8d80",
                ].map((id) => (
                  <Image
                    key={id}
                    src={`https://images.unsplash.com/${id}?q=80&w=96&auto=format&fit=crop`}
                    alt=""
                    width={40}
                    height={40}
                    className="h-10 w-10 rounded-full object-cover ring-2 ring-white"
                  />
                ))}
              </div>
              <div>
                <div className="flex gap-0.5 text-amber-400">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                <p className="mt-0.5 text-sm text-slate-600">
                  {counts && counts.users > 0 ? (
                    <>
                      Trusted by <span className="font-semibold text-slate-900">{compact(counts.users)}+</span> people in Jos
                    </>
                  ) : (
                    "Trusted by people across Jos"
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Visual */}
          <div className="relative mx-auto w-full max-w-md lg:max-w-none animate-fade-up [animation-delay:120ms]">
            <div className="relative overflow-hidden rounded-[28px] bg-slate-100 shadow-[0_30px_80px_-20px_rgb(15_23_42/0.35)] ring-1 ring-slate-900/5">
              <Image
                src="/hero-biker.png"
                alt="Transly rider delivering in Jos"
                width={1200}
                height={1500}
                priority
                className="aspect-[4/5] w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />

              <div className="absolute left-4 right-4 top-4 flex items-center gap-3 rounded-2xl bg-white/95 p-3.5 shadow-lg backdrop-blur">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-600 text-white">
                  <Truck className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Live delivery</p>
                  <p className="truncate text-sm font-semibold text-slate-900">Terminus → Rayfield</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">On the way</span>
              </div>

              <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-white/95 p-4 shadow-lg backdrop-blur">
                <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Picked up</span>
                  <span className="font-semibold text-slate-900">ETA 12 min</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-orange-500 to-orange-600" />
                </div>
              </div>
            </div>

            <div className="absolute -left-6 top-1/2 hidden items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-[var(--shadow-lift)] animate-float lg:flex">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Secure delivery</p>
                <p className="text-xs text-slate-500">Verified riders only</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Stats strip ───────── */}
      <section className="border-y border-slate-100 bg-slate-50/60">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-y-8 px-4 py-10 sm:px-6 md:grid-cols-4">
          {[
            { value: counts && counts.shipments > 0 ? `${compact(counts.shipments)}+` : "—", label: "Deliveries completed" },
            { value: counts && counts.users > 0 ? `${compact(counts.users)}+` : "—", label: "Registered customers" },
            { value: "<45 min", label: "Typical delivery time" },
            { value: "24/7", label: "Live support" },
          ].map((s) => (
            <div key={s.label} className="text-center md:border-r md:border-slate-200 md:last:border-r-0">
              <p className="font-display text-3xl font-bold tracking-tight text-slate-900 tabular-nums">{s.value}</p>
              <p className="mt-1 text-sm text-slate-500">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ───────── Services ───────── */}
      <section className="py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="eyebrow">What we do</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Everything you need moved, handled in one place.
            </h2>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {services.map(({ icon: Icon, title, text, href, cta, featured }) => (
              <Link
                key={title}
                href={href}
                className={
                  featured
                    ? "group relative overflow-hidden rounded-3xl bg-gradient-to-br from-orange-500 to-orange-700 p-8 text-white shadow-[var(--shadow-brand)] transition-transform hover:-translate-y-1"
                    : "group rounded-3xl border border-slate-200 bg-white p-8 shadow-[var(--shadow-soft)] card-hover"
                }
              >
                {featured && <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />}
                <div className={featured ? "flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20" : "flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 ring-1 ring-orange-100"}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-6 text-xl font-semibold">{title}</h3>
                <p className={featured ? "mt-2 text-sm leading-relaxed text-orange-50/90" : "mt-2 text-sm leading-relaxed text-slate-500"}>{text}</p>
                <span className={featured ? "mt-6 inline-flex items-center gap-1.5 text-sm font-semibold" : "mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-orange-600"}>
                  {cta} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── How it works ───────── */}
      <section className="border-y border-slate-100 bg-slate-50/60 py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">How it works</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Delivered in three simple steps.</h2>
          </div>

          <ol className="relative mt-16 grid gap-10 md:grid-cols-3 md:gap-8">
            <div className="pointer-events-none absolute left-[16%] right-[16%] top-7 hidden h-px bg-gradient-to-r from-transparent via-slate-300 to-transparent md:block" />
            {steps.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="relative text-center">
                <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-orange-600 shadow-[var(--shadow-card)] ring-1 ring-slate-200">
                  <Icon className="h-6 w-6" />
                  <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                    {i + 1}
                  </span>
                </div>
                <h3 className="mt-6 text-lg font-semibold text-slate-900">{title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-slate-500">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────── Why Transly ───────── */}
      <section className="relative overflow-hidden bg-slate-950 py-24 text-white lg:py-28">
        <div className="pointer-events-none absolute -left-40 top-0 h-96 w-96 rounded-full bg-orange-600/20 blur-[120px]" />
        <div className="relative mx-auto grid max-w-7xl gap-16 px-4 sm:px-6 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="eyebrow !text-orange-400">The Transly advantage</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Built for Jos. <span className="text-slate-400">Optimised for reliability.</span>
            </h2>
            <div className="mt-12 grid gap-8 sm:grid-cols-2">
              {benefits.map(({ icon: Icon, title, text }) => (
                <div key={title}>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 ring-1 ring-white/10">
                    <Icon className="h-5 w-5 text-orange-400" />
                  </div>
                  <h3 className="mt-4 font-semibold">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{text}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-4 pt-10">
              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-7">
                <Zap className="h-5 w-5 text-orange-400" />
                <p className="mt-6 font-display text-4xl font-bold tabular-nums">
                  {counts && counts.shipments > 0 ? `${compact(counts.shipments)}+` : "Fast"}
                </p>
                <p className="mt-1 text-sm text-slate-400">Deliveries across Jos</p>
              </div>
              <div className="rounded-3xl bg-gradient-to-br from-orange-500 to-orange-700 p-7">
                <Clock className="h-5 w-5 text-orange-100" />
                <p className="mt-6 font-display text-4xl font-bold">&lt;45m</p>
                <p className="mt-1 text-sm text-orange-100">Typical in-city delivery</p>
              </div>
            </div>
            <div className="space-y-4">
              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-7">
                <Headphones className="h-5 w-5 text-orange-400" />
                <p className="mt-6 font-display text-4xl font-bold">24/7</p>
                <p className="mt-1 text-sm text-slate-400">Live chat support</p>
              </div>
              <div className="relative h-56 overflow-hidden rounded-3xl border border-white/10">
                <Image
                  src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=900&auto=format&fit=crop"
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 300px, 50vw"
                  className="object-cover opacity-40"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 to-transparent" />
                <p className="absolute bottom-6 left-6 right-6 font-semibold leading-snug">Real-time visibility on every delivery</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── CTA ───────── */}
      <section className="py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-orange-500 via-orange-600 to-orange-700 px-6 py-16 text-center shadow-[var(--shadow-brand)] sm:px-16 lg:py-20">
            <div className="pointer-events-none absolute inset-0 bg-grid opacity-20 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
            <div className="relative">
              <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight text-white text-balance sm:text-5xl">
                Your next delivery is a few taps away.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-lg text-orange-50/90">
                Join the residents and businesses across Jos who rely on Transly every day.
              </p>
              <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
                <Button size="lg" onClick={() => router.push("/signup")} className="bg-white !text-orange-700 hover:bg-orange-50 hover:shadow-lg">
                  Create a free account
                </Button>
                <Button size="lg" onClick={() => router.push("/request")} className="bg-white/10 ring-1 ring-white/30 hover:bg-white/20">
                  Book a rider <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
