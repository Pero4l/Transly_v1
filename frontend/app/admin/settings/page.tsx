"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ChefHat, Package, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Input";
import { AddressInput } from "@/components/ui/AddressInput";
import { PageHeader, Skeleton } from "@/components/ui/Feedback";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";
import { formatNaira } from "@/lib/format";

type Settings = {
  SHIPMENT_BASE_FARE: string;
  SHIPMENT_PRICE_PER_KM: string;
  FOOD_BASE_FARE: string;
  FOOD_PRICE_PER_KM: string;
  FOOD_ORIGIN_LOCATION: string;
};
type Key = keyof Settings;

// Same fallbacks the backend applies when a key has never been saved
const DEFAULTS: Settings = {
  SHIPMENT_BASE_FARE: "1500",
  SHIPMENT_PRICE_PER_KM: "500",
  FOOD_BASE_FARE: "100",
  FOOD_PRICE_PER_KM: "200",
  FOOD_ORIGIN_LOCATION: "Transly Kitchen, Jos",
};

function MoneyField({ id, label, value, onChange, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-400">₦</span>
        <input
          id={id}
          type="number"
          min={0}
          step="any"
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="field pl-8 tabular-nums"
          required
        />
      </div>
      {hint && <p className="mt-1.5 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export default function AdminSettingsPage() {
  const { token } = useSession();
  const [saved, setSaved] = useState<Settings>(DEFAULTS);
  const [form, setForm] = useState<Settings>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [savingSection, setSavingSection] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/admin/settings", {}, token);
      const data = await res.json();
      if (data.success) {
        const s = data.settings || {};
        const next: Settings = {
          SHIPMENT_BASE_FARE: String(s.SHIPMENT_BASE_FARE ?? s.BASE_FARE ?? DEFAULTS.SHIPMENT_BASE_FARE),
          SHIPMENT_PRICE_PER_KM: String(s.SHIPMENT_PRICE_PER_KM ?? s.PRICE_PER_MILE ?? DEFAULTS.SHIPMENT_PRICE_PER_KM),
          FOOD_BASE_FARE: String(s.FOOD_BASE_FARE ?? s.BASE_FARE ?? DEFAULTS.FOOD_BASE_FARE),
          FOOD_PRICE_PER_KM: String(s.FOOD_PRICE_PER_KM ?? s.PRICE_PER_MILE ?? DEFAULTS.FOOD_PRICE_PER_KM),
          FOOD_ORIGIN_LOCATION: String(s.FOOD_ORIGIN_LOCATION ?? DEFAULTS.FOOD_ORIGIN_LOCATION),
        };
        setSaved(next);
        setForm(next);
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const set = (key: Key) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  const saveSection = async (section: string, keys: Key[]) => {
    const changed = keys.filter((k) => form[k] !== saved[k]);
    if (changed.length === 0) return;
    setSavingSection(section);
    try {
      for (const key of changed) {
        const res = await apiFetch("/admin/settings", { method: "POST", body: JSON.stringify({ key, value: form[key] }) }, token);
        if (!res.ok) throw new Error(key);
      }
      setSaved((s) => ({ ...s, ...Object.fromEntries(changed.map((k) => [k, form[k]])) }));
      toast.success(`${section} settings saved`);
    } catch {
      toast.error("Some settings couldn't be saved. Please try again.");
    } finally {
      setSavingSection(null);
    }
  };

  const isDirty = (keys: Key[]) => keys.some((k) => form[k] !== saved[k]);
  const example = (base: string, perKm: string) => formatNaira(Number(base || 0) + 10 * Number(perKm || 0));

  const SHIPMENT_KEYS: Key[] = ["SHIPMENT_BASE_FARE", "SHIPMENT_PRICE_PER_KM"];
  const FOOD_KEYS: Key[] = ["FOOD_BASE_FARE", "FOOD_PRICE_PER_KM", "FOOD_ORIGIN_LOCATION"];

  if (loading) {
    return (
      <>
        <PageHeader title="Settings" description="Pricing and delivery configuration." />
        <div className="space-y-6">
          <Skeleton className="h-60 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Settings" description="Pricing and delivery configuration. Changes apply to new orders immediately." />

      <div className="max-w-3xl space-y-6">
        <Card>
          <div className="flex items-start gap-3 border-b border-slate-100 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><Package className="h-5 w-5" /></div>
            <div>
              <h2 className="font-semibold text-slate-900">Package delivery pricing</h2>
              <p className="text-sm text-slate-500">Price = base fare + (distance × per-km rate)</p>
            </div>
          </div>
          <div className="grid gap-5 p-6 sm:grid-cols-2">
            <MoneyField id="sbf" label="Base fare" value={form.SHIPMENT_BASE_FARE} onChange={set("SHIPMENT_BASE_FARE")} />
            <MoneyField id="spk" label="Per-km rate" value={form.SHIPMENT_PRICE_PER_KM} onChange={set("SHIPMENT_PRICE_PER_KM")} />
          </div>
          <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">A 10 km delivery costs <span className="font-semibold text-slate-900">{example(form.SHIPMENT_BASE_FARE, form.SHIPMENT_PRICE_PER_KM)}</span></p>
            <Button onClick={() => saveSection("Package pricing", SHIPMENT_KEYS)} disabled={!isDirty(SHIPMENT_KEYS)} loading={savingSection === "Package pricing"}>
              <Save className="h-4 w-4" /> Save
            </Button>
          </div>
        </Card>

        <Card>
          <div className="flex items-start gap-3 border-b border-slate-100 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><ChefHat className="h-5 w-5" /></div>
            <div>
              <h2 className="font-semibold text-slate-900">Food delivery</h2>
              <p className="text-sm text-slate-500">Delivery fee and the kitchen location distances are measured from.</p>
            </div>
          </div>
          <div className="grid gap-5 p-6 sm:grid-cols-2">
            <MoneyField id="fbf" label="Base fare" value={form.FOOD_BASE_FARE} onChange={set("FOOD_BASE_FARE")} />
            <MoneyField id="fpk" label="Per-km rate" value={form.FOOD_PRICE_PER_KM} onChange={set("FOOD_PRICE_PER_KM")} />
            <div className="sm:col-span-2">
              <Label htmlFor="origin">Kitchen address</Label>
              <AddressInput id="origin" value={form.FOOD_ORIGIN_LOCATION} onChange={set("FOOD_ORIGIN_LOCATION")} detectLocation placeholder="Kitchen address, or “lat, lng”" />
              <p className="mt-1.5 text-xs text-slate-400">Used as the starting point for every food delivery distance. Pick a suggestion, or enter exact coordinates as “lat, lng”.</p>
            </div>
          </div>
          <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">A 10 km food delivery costs <span className="font-semibold text-slate-900">{example(form.FOOD_BASE_FARE, form.FOOD_PRICE_PER_KM)}</span></p>
            <Button onClick={() => saveSection("Food delivery", FOOD_KEYS)} disabled={!isDirty(FOOD_KEYS)} loading={savingSection === "Food delivery"}>
              <Save className="h-4 w-4" /> Save
            </Button>
          </div>
        </Card>
      </div>
    </>
  );
}
