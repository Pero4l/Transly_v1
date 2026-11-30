"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { toast } from "sonner";
import { ArrowRight, Check, Crosshair, Loader2, Lock, MapPin, Package, User, UserRound } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Label } from "@/components/ui/Input";
import type { MapPickerProps, PointType } from "@/components/shipments/MapPicker";
import { AddressInput, useDetectLocation } from "@/components/ui/AddressInput";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/cn";
import { coordsLabel, geocodeAddress, pointKey, routeBetween, type LatLng, type RouteInfo } from "@/lib/geo";

const MapPicker = dynamic<MapPickerProps>(() => import("@/components/shipments/MapPicker"), {
  ssr: false,
  loading: () => <div className="h-[380px] w-full animate-pulse bg-slate-100 md:h-[460px]" />,
});

// Mirrors the backend's fallback pricing so the quote is right even before settings load
const DEFAULT_RATES = { BASE_FARE: 1500, PRICE_PER_KM: 500 };

const PRODUCT_TYPES = ["Documents", "Electronics", "Clothing", "Food", "Groceries", "Health", "Other"];

const rate = (v: unknown, fallback: number) => {
  const n = parseFloat(String(v));
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

function SectionCard({ step, title, icon: Icon, children }: { step: number; title: string; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <Card className="p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-orange-600 ring-1 ring-orange-100">
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Step {step}</p>
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        </div>
      </div>
      {children}
    </Card>
  );
}

export default function RequestPage() {
  const { user, token, loading: sessionLoading } = useSession();
  const router = useRouter();

  const [formData, setFormData] = useState({
    origin: "",
    destination: "",
    description: "",
    productType: "",
    senderName: "",
    senderPhone: "",
    receiverName: "",
    receiverPhone: "",
    receiverAddress: "",
  });
  const [points, setPoints] = useState<Record<PointType, LatLng | null>>({ origin: null, destination: null });
  const [resolving, setResolving] = useState<Record<PointType, boolean>>({ origin: false, destination: false });
  const [focus, setFocus] = useState<LatLng | null>(null);
  const [activeType, setActiveType] = useState<PointType>("origin");
  const [route, setRoute] = useState<{ key: string; info: RouteInfo } | null>(null);
  const [rates, setRates] = useState(DEFAULT_RATES);
  const [loading, setLoading] = useState(false);
  const hasDestination = useRef(false);

  useEffect(() => {
    if (sessionLoading) return;
    if (!user) {
      router.push("/login");
      return;
    }
    if (!user.phone || !user.address) {
      router.push("/onboarding");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      senderName: prev.senderName || user.name || "",
      senderPhone: prev.senderPhone || user.phone || "",
    }));

    apiFetch("/shipments/settings/pricing", {}, token)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.settings) {
          setRates({
            BASE_FARE: rate(data.settings.BASE_FARE, DEFAULT_RATES.BASE_FARE),
            PRICE_PER_KM: rate(data.settings.PRICE_PER_KM ?? data.settings.PRICE_PER_MILE, DEFAULT_RATES.PRICE_PER_KM),
          });
        }
      })
      .catch(() => {});
  }, [user, sessionLoading, router, token]);

  // Road distance between the pins; a result only counts if it belongs to the current pair of pins
  const routeKey = points.origin && points.destination ? `${pointKey(points.origin)}|${pointKey(points.destination)}` : "";
  const activeRoute = route && route.key === routeKey ? route.info : null;
  const routeLoading = !!routeKey && !activeRoute;

  useEffect(() => {
    if (!routeKey || !points.origin || !points.destination) return;
    let cancelled = false;
    routeBetween(points.origin, points.destination).then((info) => {
      if (!cancelled) setRoute({ key: routeKey, info });
    });
    return () => {
      cancelled = true;
    };
  }, [routeKey, points.origin, points.destination]);

  // Distance sent to the server (rounded up to whole km, as before)
  const distance = activeRoute ? Math.ceil(activeRoute.km) : 0;
  const mileage = distance * rates.PRICE_PER_KM;
  const total = rates.BASE_FARE + mileage;

  const set = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setFormData((f) => ({ ...f, [e.target.name]: e.target.value }));

  const setAddressText = useCallback((type: PointType, text: string) => {
    setFormData((prev) => (type === "origin" ? { ...prev, origin: text } : { ...prev, destination: text, receiverAddress: text }));
  }, []);

  /** A pin was set (map tap, drag, suggestion or GPS). `address` undefined = still being looked up. */
  const handlePick = useCallback(
    (type: PointType, point: LatLng, address?: string) => {
      setPoints((prev) => ({ ...prev, [type]: point }));
      setAddressText(type, address === undefined ? coordsLabel(point) : address || coordsLabel(point));
      if (type === "origin") {
        // Guide the user to the next pin
        if (!hasDestination.current) setActiveType("destination");
      } else {
        hasDestination.current = true;
      }
    },
    [setAddressText],
  );

  const { detect, detecting } = useDetectLocation((place) => {
    handlePick("origin", place, place.address);
    setFocus(place);
  });

  /** Find a pin for an address that was typed rather than picked. */
  const resolveTyped = async (type: PointType): Promise<LatLng | null> => {
    const text = formData[type].trim();
    if (!text) {
      toast.error(`Set the ${type === "origin" ? "pickup" : "drop-off"} location on the map.`);
      return null;
    }
    setResolving((r) => ({ ...r, [type]: true }));
    const hit = await geocodeAddress(text);
    setResolving((r) => ({ ...r, [type]: false }));
    if (!hit) {
      toast.error(`We couldn't find "${text}". Choose a suggestion from the list or tap the spot on the map.`);
      return null;
    }
    setPoints((prev) => ({ ...prev, [type]: hit }));
    if (type === "destination") hasDestination.current = true;
    setFocus(hit);
    return hit;
  };

  const onAddressBlur = (type: PointType) => {
    // Typing never moves an existing pin (people add gate/landmark notes) — only find one if it's missing
    if (!points[type] && formData[type].trim()) resolveTyped(type);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Addresses typed without picking a suggestion still need a pin
    const o = points.origin || (await resolveTyped("origin"));
    const d = points.destination || (await resolveTyped("destination"));
    if (!o || !d) return;
    if (!activeRoute) {
      toast.message("Still calculating the route — one moment.");
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch(
        "/shipments",
        { method: "POST", body: JSON.stringify({ ...formData, distance, originCoords: o, destCoords: d }) },
        token,
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        if (data.code === "PHONE_REQUIRED") {
          toast.error(data.error, { action: { label: "Add phone", onClick: () => router.push("/profile") } });
        } else {
          toast.error(data.error || "We couldn't create your shipment.");
        }
        return;
      }

      toast.success(`Shipment ${data.shipment.trackingNumber} created. Taking you to payment…`);
      const payRes = await apiFetch("/payment/initialize", { method: "POST", body: JSON.stringify({ shipmentId: data.shipment.id }) }, token);
      const payData = await payRes.json();
      if (payData.success && payData.authorization_url) {
        window.location.href = payData.authorization_url;
      } else {
        toast.error(payData.error || "Payment is unavailable right now — you can pay later from your dashboard.");
        router.push("/dashboard");
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const routeReady = !!points.origin && !!points.destination;

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:pt-10">
        <div className="mb-8">
          <p className="eyebrow">New delivery</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Send a package</h1>
          <p className="mt-1.5 text-slate-500">Pin pickup and drop-off on the map, add the details, and you&apos;ll get an instant price.</p>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            {/* Step 1: Route */}
            <Card className="overflow-hidden">
              <div className="flex flex-col gap-4 p-6 pb-4 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-orange-600 ring-1 ring-orange-100">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Step 1</p>
                    <h2 className="text-base font-semibold text-slate-900">Route</h2>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Which point are you setting?">
                    {(["origin", "destination"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        role="tab"
                        aria-selected={activeType === t}
                        onClick={() => setActiveType(t)}
                        className={cn(
                          "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
                          activeType === t ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800",
                        )}
                      >
                        <span className={cn("flex h-4 w-4 items-center justify-center rounded-full text-[9px] text-white", t === "origin" ? "bg-slate-800" : "bg-orange-600")}>
                          {t === "origin" ? "A" : "B"}
                        </span>
                        {t === "origin" ? "Pickup" : "Drop-off"}
                        {points[t] && <Check className="h-3 w-3 text-emerald-600" />}
                      </button>
                    ))}
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={detect} loading={detecting} aria-label="Use my location as pickup">
                    {!detecting && <Crosshair className="h-3.5 w-3.5" />}
                    <span className="hidden sm:inline">{detecting ? "Locating…" : "Use my location"}</span>
                  </Button>
                </div>
              </div>

              <MapPicker
                onPick={handlePick}
                origin={points.origin}
                destination={points.destination}
                activeType={activeType}
                focus={focus}
                directions={activeRoute?.directions}
              />

              <div className="grid gap-4 p-6 md:grid-cols-2">
                {(["origin", "destination"] as const).map((t) => (
                  <div key={t}>
                    <Label htmlFor={t}>{t === "origin" ? "Pickup address" : "Drop-off address"}</Label>
                    <AddressInput
                      id={t}
                      name={t}
                      value={formData[t]}
                      onChange={(text) => setAddressText(t, text)}
                      onPlaceSelect={(place) => {
                        handlePick(t, place, place.address);
                        setFocus(place);
                      }}
                      onFocus={() => setActiveType(t)}
                      onBlur={() => onAddressBlur(t)}
                      placeholder="Search, or tap the map"
                      required
                      className={cn(activeType === t && (t === "origin" ? "border-slate-400" : "border-orange-400"))}
                    />
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
                      {resolving[t] ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" /> Finding this address…
                        </>
                      ) : points[t] ? (
                        <>
                          <MapPin className="h-3 w-3 text-emerald-600" /> Pinned on the map. Add landmarks freely; drag the pin to move it.
                        </>
                      ) : (
                        "Pick a suggestion or tap the map so we know the exact spot."
                      )}
                    </p>
                  </div>
                ))}
              </div>
            </Card>

            {/* Step 2: Package */}
            <SectionCard step={2} title="Package details" icon={Package}>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="productType">Category</Label>
                  <select id="productType" name="productType" value={formData.productType} onChange={set} required className="field appearance-none invalid:text-slate-400 bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%2394a3b8%22 stroke-width=%222.5%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:14px] bg-[right_14px_center] bg-no-repeat pr-10">
                    <option value="" disabled>
                      Select a category
                    </option>
                    {PRODUCT_TYPES.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="description">What are you sending?</Label>
                  <Input id="description" name="description" value={formData.description} onChange={set} minLength={10} required placeholder="e.g. A sealed envelope with documents" />
                </div>
              </div>
            </SectionCard>

            {/* Step 3: People */}
            <SectionCard step={3} title="Sender & receiver" icon={UserRound}>
              <div className="grid gap-6 md:grid-cols-2">
                <fieldset className="space-y-4">
                  <legend className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <User className="h-4 w-4 text-slate-400" /> Sender
                  </legend>
                  <div>
                    <Label htmlFor="senderName">Full name</Label>
                    <Input id="senderName" name="senderName" value={formData.senderName} onChange={set} required />
                  </div>
                  <div>
                    <Label htmlFor="senderPhone">Phone number</Label>
                    <Input id="senderPhone" name="senderPhone" type="tel" value={formData.senderPhone} onChange={set} required />
                  </div>
                </fieldset>
                <fieldset className="space-y-4 md:border-l md:border-slate-100 md:pl-6">
                  <legend className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <User className="h-4 w-4 text-orange-500" /> Receiver
                  </legend>
                  <div>
                    <Label htmlFor="receiverName">Full name</Label>
                    <Input id="receiverName" name="receiverName" value={formData.receiverName} onChange={set} required placeholder="Who's receiving it?" />
                  </div>
                  <div>
                    <Label htmlFor="receiverPhone">Phone number</Label>
                    <Input id="receiverPhone" name="receiverPhone" type="tel" value={formData.receiverPhone} onChange={set} required placeholder="080…" />
                  </div>
                </fieldset>
              </div>
            </SectionCard>
          </div>

          {/* Summary */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <Card className="overflow-hidden">
              <div className="bg-slate-900 p-6 text-white">
                <p className="text-sm text-slate-400">Estimated total</p>
                <p className="mt-1 font-display text-4xl font-bold tracking-tight tabular-nums">{formatNaira(total)}</p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                  {routeLoading ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" /> Calculating route…
                    </>
                  ) : activeRoute ? (
                    activeRoute.road ? `${distance} km by road` : `About ${distance} km (estimated)`
                  ) : (
                    "Set both points to calculate distance"
                  )}
                </p>
              </div>
              <div className="space-y-3 p-6 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Base fare</span>
                  <span className="font-medium text-slate-900">{formatNaira(rates.BASE_FARE)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">
                    Distance ({distance} km × {formatNaira(rates.PRICE_PER_KM)})
                  </span>
                  <span className="font-medium text-slate-900">{formatNaira(mileage)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-3 text-base">
                  <span className="font-semibold text-slate-900">Total</span>
                  <span className="font-bold text-orange-600">{formatNaira(total)}</span>
                </div>

                <ul className="space-y-2 pt-2 text-xs">
                  {[
                    { ok: !!points.origin, label: "Pickup set" },
                    { ok: !!points.destination, label: "Drop-off set" },
                    { ok: !!formData.receiverName && !!formData.receiverPhone, label: "Receiver details" },
                  ].map((c) => (
                    <li key={c.label} className={cn("flex items-center gap-2", c.ok ? "text-emerald-700" : "text-slate-400")}>
                      <span className={cn("flex h-4 w-4 items-center justify-center rounded-full", c.ok ? "bg-emerald-100" : "bg-slate-100")}>
                        {c.ok && <Check className="h-2.5 w-2.5" />}
                      </span>
                      {c.label}
                    </li>
                  ))}
                </ul>

                <Button type="submit" size="lg" className="mt-3 w-full" loading={loading} disabled={!routeReady || routeLoading}>
                  {loading ? "Creating shipment…" : <>Continue to payment <ArrowRight className="h-4 w-4" /></>}
                </Button>
                <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
                  <Lock className="h-3 w-3" /> Secure payment via Paystack
                </p>
              </div>
            </Card>
          </aside>
        </form>
      </div>
    </div>
  );
}
