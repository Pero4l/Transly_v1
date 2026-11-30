"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Mail, Phone, Plus, Truck, UserCheck, UserX } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input, Label } from "@/components/ui/Input";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/Feedback";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { Avatar, SearchInput, Table, Td, Th, THead, Tr } from "@/components/admin/Table";
import { useSuspend } from "@/components/admin/useSuspend";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Driver = any;

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  address: "",
  vehicleType: "",
  licenseNumber: "",
  nin: "",
  guarantor_name: "",
  guarantor_phone: "",
  guarantor_address: "",
  guarantor_nin: "",
};

const FIELDS: Array<{ section: string; fields: Array<{ key: keyof typeof EMPTY_FORM; label: string; type?: string; placeholder?: string }> }> = [
  {
    section: "Personal details",
    fields: [
      { key: "name", label: "Full name" },
      { key: "email", label: "Email", type: "email" },
      { key: "phone", label: "Phone", type: "tel" },
      { key: "nin", label: "NIN" },
      { key: "address", label: "Home address" },
    ],
  },
  {
    section: "Vehicle",
    fields: [
      { key: "vehicleType", label: "Vehicle type", placeholder: "e.g. Motorcycle" },
      { key: "licenseNumber", label: "Plate / licence number" },
    ],
  },
  {
    section: "Guarantor",
    fields: [
      { key: "guarantor_name", label: "Full name" },
      { key: "guarantor_phone", label: "Phone", type: "tel" },
      { key: "guarantor_nin", label: "NIN" },
      { key: "guarantor_address", label: "Address" },
    ],
  },
];

export default function AdminDriversPage() {
  const { token } = useSession();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/admin/drivers", {}, token);
      const data = await res.json();
      if (data.success) setDrivers(data.drivers || []);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const suspend = useSuspend(token, (id, is_suspended) => setDrivers((prev) => prev.map((d) => (d.id === id ? { ...d, is_suspended } : d))));

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return drivers.filter((d) => !q || `${d.name} ${d.email} ${d.phone} ${d.driverProfile?.licenseNumber || ""}`.toLowerCase().includes(q));
  }, [drivers, query]);

  const register = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch("/admin/driver", { method: "POST", body: JSON.stringify(form) }, token);
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success(`${form.name} registered. Login details were emailed to ${form.email}.`);
        setForm(EMPTY_FORM);
        setFormOpen(false);
        load();
      } else {
        toast.error(data.error || "Couldn't register driver");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Drivers"
        description="Your delivery fleet. Registered drivers receive a temporary password by email."
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="h-4 w-4" /> Register driver
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">
            <span className="font-semibold text-slate-900">{drivers.filter((d) => !d.is_suspended).length}</span> active ·{" "}
            {drivers.filter((d) => d.is_suspended).length} suspended
          </p>
          <SearchInput value={query} onChange={setQuery} placeholder="Search name, email, plate…" className="sm:w-72" />
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12" />)}
          </div>
        ) : visible.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={Truck}
              title={drivers.length === 0 ? "No drivers yet" : "No drivers match"}
              description={drivers.length === 0 ? "Register your first driver to start dispatching shipments." : "Try a different search."}
              action={drivers.length === 0 && <Button onClick={() => setFormOpen(true)}><Plus className="h-4 w-4" /> Register driver</Button>}
              className="border-0"
            />
          </div>
        ) : (
          <Table>
            <THead>
              <Th>Driver</Th>
              <Th className="hidden md:table-cell">Contact</Th>
              <Th className="hidden lg:table-cell">Vehicle</Th>
              <Th>Status</Th>
              <Th className="text-right">Actions</Th>
            </THead>
            <tbody>
              {visible.map((d) => (
                <Tr key={d.id} className={d.is_suspended ? "bg-slate-50/50" : ""}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar name={d.name} className="bg-orange-50 text-orange-700" />
                      <p className="font-semibold text-slate-900">{d.name}</p>
                    </div>
                  </Td>
                  <Td className="hidden md:table-cell">
                    <p className="flex items-center gap-1.5 text-slate-600"><Mail className="h-3.5 w-3.5 text-slate-400" /> {d.email}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500"><Phone className="h-3 w-3 text-slate-400" /> {d.phone || "—"}</p>
                  </Td>
                  <Td className="hidden lg:table-cell">
                    <p className="text-slate-700">{d.driverProfile?.vehicleType || "—"}</p>
                    <p className="font-mono text-xs text-slate-500">{d.driverProfile?.licenseNumber || ""}</p>
                  </Td>
                  <Td>
                    <Badge variant={d.is_suspended ? "error" : "success"} dot>
                      {d.is_suspended ? "Suspended" : "Active"}
                    </Badge>
                  </Td>
                  <Td className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => suspend.ask(d)}
                      className={d.is_suspended ? "text-emerald-700 hover:bg-emerald-50" : "text-red-600 hover:bg-red-50"}
                    >
                      {d.is_suspended ? <><UserCheck className="h-4 w-4" /> Reactivate</> : <><UserX className="h-4 w-4" /> Suspend</>}
                    </Button>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Register a driver"
        description="A temporary password will be emailed to the driver."
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button type="submit" form="driver-form" loading={saving}>{saving ? "Registering…" : "Register driver"}</Button>
          </>
        }
      >
        <form id="driver-form" onSubmit={register} className="space-y-6">
          {FIELDS.map((group) => (
            <fieldset key={group.section}>
              <legend className="mb-3 text-sm font-semibold text-slate-900">{group.section}</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                {group.fields.map((f) => (
                  <div key={f.key}>
                    <Label htmlFor={`d-${f.key}`}>{f.label}</Label>
                    <Input
                      id={`d-${f.key}`}
                      type={f.type || "text"}
                      placeholder={f.placeholder}
                      value={form[f.key]}
                      onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                      required
                    />
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
        </form>
      </Modal>

      <ConfirmDialog
        open={!!suspend.target}
        onClose={suspend.cancel}
        onConfirm={suspend.confirm}
        loading={suspend.busy}
        destructive={!suspend.target?.is_suspended}
        title={suspend.target?.is_suspended ? `Reactivate ${suspend.target?.name}?` : `Suspend ${suspend.target?.name}?`}
        description={suspend.target?.is_suspended ? "They'll be able to sign in and receive deliveries again." : "They won't be able to sign in or receive new deliveries until reactivated."}
        confirmLabel={suspend.target?.is_suspended ? "Reactivate" : "Suspend"}
      />
    </>
  );
}
