"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { toast } from "sonner";
import { ArrowRight, Check, Crosshair, Lock, MapPin, Package, User, UserRound } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Label } from "@/components/ui/Input";
import type { MapPickerProps } from "@/components/shipments/MapPicker";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/cn";

const MapPicker = dynamic<MapPickerProps>(() => import("@/components/shipments/MapPicker"), {
  ssr: false,
  loading: () => <div className="h-[380px] w-full animate-pulse bg-slate-100 md:h-[460px]" />,
});

const JOS_CENTER: [number, number] = [9.8965, 8.8583];
// Mirrors the backend's fallback pricing so the quote is right even before settings load
const DEFAULT_RATES = { BASE_FARE: 1500, PRICE_PER_KM: 500 };

const PRODUCT_TYPES = ["Documents", "Electronics", "Clothing", "Food", "Groceries", "Health", "Other"];

type LatLng = [number, number];

function haversineKm(a: LatLng, b: LatLng) {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLon = ((b[1] - a[1]) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos((a[0] * Math.PI) / 180) * Math.cos((b[0] * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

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
  const [coords, setCoords] = useState<{ origin: LatLng | null; destination: LatLng | null }>({ origin: null, destination: null });
  const [mapCenter, setMapCenter] = useState<LatLng>(JOS_CENTER);
  const [activeType, setActiveType] = useState<"origin" | "destination">("origin");
  const [rates, setRates] = useState(DEFAULT_RATES);
  const [loading, setLoading] = useState(false);
  const [detecting, setDetecting] = useState(false);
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
            BASE_FARE: parseFloat(data.settings.BASE_FARE) || DEFAULT_RATES.BASE_FARE,
            PRICE_PER_KM: parseFloat(data.settings.PRICE_PER_KM ?? data.settings.PRICE_PER_MILE) || DEFAULT_RATES.PRICE_PER_KM,
          });
        }
      })
      .catch(() => {});
  }, [user, sessionLoading, router, token]);

  // Distance sent to the server (rounded up to whole km, as before)
  const distance = coords.origin && coords.destination ? Math.ceil(haversineKm(coords.origin, coords.destination)) : 0;
  const mileage = distance * rates.PRICE_PER_KM;
  const total = rates.BASE_FARE + mileage;

  const set = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setFormData((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleLocationSelect = useCallback(
    (lat: number, lng: number, type: "origin" | "destination", address?: string) => {
      const label = address || `Pinned location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
      setCoords((prev) => ({ ...prev, [type]: [lat, lng] }));
      if (type === "origin") {
        setFormData((prev) => ({ ...prev, origin: label }));
        // Guide the user to the next pin
        if (!hasDestination.current) setActiveType("destination");
      } else {
        hasDestination.current = true;
        setFormData((prev) => ({ ...prev, destination: label, receiverAddress: label }));
      }
    },
    [],
  );

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Your browser doesn't support location detection.");
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords: { latitude, longitude } }) => {
        setMapCenter([latitude, longitude]);
        handleLocationSelect(latitude, longitude, "origin", "Current location");
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
          const data = await res.json();
          if (data.display_name) setFormData((prev) => ({ ...prev, origin: data.display_name }));
        } catch {
          /* keep the coordinate label */
        }
        setDetecting(false);
      },
      () => {
        toast.error("We couldn't get your location. Check your browser's location permission.");
        setDetecting(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coords.origin || !coords.destination) {
      toast.error("Set both pickup and drop-off on the map first.");
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch(
        "/shipments",
        { method: "POST", body: JSON.stringify({ ...formData, distance, originCoords: coords.origin, destCoords: coords.destination }) },
        token,
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "We couldn't create your shipment.");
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

  const routeReady = !!coords.origin && !!coords.destination;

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
                        {coords[t] && <Check className="h-3 w-3 text-emerald-600" />}
                      </button>
                    ))}
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={handleDetectLocation} loading={detecting}>
                    {!detecting && <Crosshair className="h-3.5 w-3.5" />}
                    <span className="hidden sm:inline">{detecting ? "Locating…" : "Use my location"}</span>
                  </Button>
                </div>
              </div>

              <MapPicker
                onLocationSelect={handleLocationSelect}
                origin={coords.origin}
                destination={coords.destination}
                activeType={activeType}
                mapCenter={mapCenter}
              />

              <div className="grid gap-4 p-6 md:grid-cols-2">
                <div>
                  <Label htmlFor="origin">Pickup address</Label>
                  <Input
                    id="origin"
                    name="origin"
                    value={formData.origin}
                    onChange={set}
                    onFocus={() => setActiveType("origin")}
                    placeholder="Set on the map above"
                    required
                    className={cn(activeType === "origin" && "border-slate-400")}
                  />
                </div>
                <div>
                  <Label htmlFor="destination">Drop-off address</Label>
                  <Input
                    id="destination"
                    name="destination"
                    value={formData.destination}
                    onChange={(e) => {
                      set(e);
                      setFormData((f) => ({ ...f, receiverAddress: e.target.value }));
                    }}
                    onFocus={() => setActiveType("destination")}
                    placeholder="Set on the map above"
                    required
                    className={cn(activeType === "destination" && "border-orange-400")}
                  />
                </div>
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
                <p className="mt-1 text-xs text-slate-400">{routeReady ? `${distance} km route` : "Set both points to calculate distance"}</p>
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
                    { ok: !!coords.origin, label: "Pickup set" },
                    { ok: !!coords.destination, label: "Drop-off set" },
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

                <Button type="submit" size="lg" className="mt-3 w-full" loading={loading} disabled={!routeReady}>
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
