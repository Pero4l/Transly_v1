"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Calendar, CreditCard, Mail, Navigation, Package, Phone, Truck, User } from "lucide-react";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ShipmentTimeline, RouteSummary } from "./ShipmentTimeline";
import { ReviewCard } from "@/components/feedback/ReviewCard";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";
import { formatDateTime, formatNaira, initials } from "@/lib/format";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Shipment = any;

function Section({ title, icon: Icon, children }: { title: string; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <Card className="p-6">
      <h3 className="mb-5 flex items-center gap-2 text-sm font-semibold text-slate-900">
        <Icon className="h-4 w-4 text-orange-600" />
        {title}
      </h3>
      {children}
    </Card>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 text-sm [&:not(:last-child)]:border-b [&:not(:last-child)]:border-slate-100">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium text-slate-900">{children}</span>
    </div>
  );
}

function Person({ role, name, lines, tone }: { role: string; name?: string; lines: Array<{ icon: React.ComponentType<{ className?: string }>; text?: string }>; tone: string }) {
  return (
    <div className="flex gap-3">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${tone}`}>{initials(name)}</div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{role}</p>
        <p className="truncate text-sm font-semibold text-slate-900">{name || "—"}</p>
        {lines
          .filter((l) => l.text)
          .map(({ icon: Icon, text }) => (
            <p key={text} className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-500">
              <Icon className="h-3 w-3 shrink-0" /> {text}
            </p>
          ))}
      </div>
    </div>
  );
}

export function ShipmentDetails({ shipment }: { shipment: Shipment }) {
  const { token, user } = useSession();
  const [loading, setLoading] = useState(false);

  if (!shipment) return null;

  const unpaid = !shipment.paymentStatus || shipment.paymentStatus === "pending";
  const canPay = unpaid && user?.role === "customer";

  const handlePayment = async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/payment/initialize", { method: "POST", body: JSON.stringify({ shipmentId: shipment.id }) }, token);
      const data = await res.json();
      if (data.success && data.authorization_url) {
        window.location.href = data.authorization_url;
      } else {
        toast.error(data.error || "Payment gateway is unavailable right now.");
      }
    } catch {
      toast.error("Couldn't open the payment page. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header + progress */}
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Tracking number</p>
            <p className="mt-1 font-mono text-xl font-bold text-slate-900">{shipment.trackingNumber}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={shipment.status} />
            <Badge variant={unpaid ? "warning" : "success"}>{unpaid ? "Payment pending" : "Paid"}</Badge>
          </div>
        </div>
        <div className="p-6">
          <ShipmentTimeline status={shipment.status} />
        </div>
      </Card>

      {canPay && (
        <div className="flex flex-col items-start gap-4 rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-50 to-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold text-slate-900">Payment outstanding — {formatNaira(shipment.price)}</p>
              <p className="text-sm text-slate-600">Complete payment so we can dispatch a rider to this shipment.</p>
            </div>
          </div>
          <Button onClick={handlePayment} loading={loading} className="w-full sm:w-auto">
            {loading ? "Opening checkout…" : "Pay now"}
          </Button>
        </div>
      )}

      {user?.role === "customer" && shipment.status === "delivered" && shipment.customerId === user.id && (
        <ReviewCard key={shipment.id} shipmentId={shipment.id} isFood={shipment.productType === "Food"} existing={shipment.review} />
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Section title="Route" icon={Navigation}>
          <RouteSummary origin={shipment.origin} destination={shipment.destination} />
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
            <div>
              <p className="text-xs text-slate-500">Distance</p>
              <p className="text-sm font-semibold text-slate-900">{shipment.distance ? `${Number(shipment.distance).toFixed(1)} km` : "—"}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Price</p>
              <p className="text-sm font-semibold text-orange-600">{formatNaira(shipment.price)}</p>
            </div>
          </div>
        </Section>

        <Section title="Package" icon={Package}>
          <Row label="Type">{shipment.productType || "—"}</Row>
          <Row label="Created">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              {shipment.createdAt ? formatDateTime(shipment.createdAt) : "—"}
            </span>
          </Row>
          <Row label="Last update">{shipment.updatedAt ? formatDateTime(shipment.updatedAt) : "—"}</Row>
          {shipment.description && <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-600">{shipment.description}</p>}
        </Section>

        <Section title="Contacts" icon={User}>
          <div className="space-y-5">
            <Person
              role="Sender"
              name={shipment.senderName || shipment.customer?.name}
              tone="bg-orange-50 text-orange-700"
              lines={[
                { icon: Phone, text: shipment.senderPhone || shipment.customer?.phone },
                { icon: Mail, text: shipment.customer?.email },
              ]}
            />
            <Person
              role="Receiver"
              name={shipment.receiverName}
              tone="bg-sky-50 text-sky-700"
              lines={[{ icon: Phone, text: shipment.receiverPhone }]}
            />
            {shipment.driver ? (
              <Person role="Rider" name={shipment.driver.name} tone="bg-emerald-50 text-emerald-700" lines={[{ icon: Phone, text: shipment.driver.phone }]} />
            ) : (
              <div className="flex items-center gap-3 rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-500">
                <Truck className="h-4 w-4 text-slate-400" /> A rider will be assigned shortly.
              </div>
            )}
          </div>
        </Section>
      </div>
    </div>
  );
}
