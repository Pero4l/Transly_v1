"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LogOut, Mail, Phone, Save, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Label } from "@/components/ui/Input";
import { AddressInput } from "@/components/ui/AddressInput";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Feedback";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";
import { initials } from "@/lib/format";

export default function ProfilePage() {
  const { user, token, loading: sessionLoading, refreshSession, setUserData, logout } = useSession();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ phone: "", address: "" });

  useEffect(() => {
    if (sessionLoading) return;
    if (!user) {
      router.push("/login");
      return;
    }
    setForm({ phone: user.phone || "", address: user.address || "" });
  }, [sessionLoading, user, router]);

  const dirty = !!user && (form.phone !== (user.phone || "") || form.address !== (user.address || ""));

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const previous = user ? { ...user } : null;
    try {
      setUserData(form);
      const res = await apiFetch("/auth/profile", { method: "PUT", body: JSON.stringify(form) }, token);
      const data = await res.json();
      if (data.success) {
        toast.success("Profile updated");
        await refreshSession();
      } else {
        if (previous) setUserData(previous);
        toast.error(data.error || "We couldn't update your profile.");
      }
    } catch {
      if (previous) setUserData(previous);
      toast.error("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <Navbar />
      <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 lg:pt-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Profile & settings</h1>
          <p className="mt-1.5 text-slate-500">Manage your contact details and account.</p>
        </div>

        {!user ? (
          <div className="grid gap-6 lg:grid-cols-3">
            <Skeleton className="h-72 rounded-2xl" />
            <Skeleton className="h-72 rounded-2xl lg:col-span-2" />
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="h-fit overflow-hidden">
              <div className="h-20 bg-gradient-to-br from-orange-500 to-orange-700" />
              <div className="-mt-10 px-6 pb-6">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white text-2xl font-bold text-orange-600 shadow-lg ring-4 ring-white">
                  {initials(user.name)}
                </div>
                <h2 className="mt-4 text-lg font-semibold text-slate-900">{user.name}</h2>
                <Badge variant="brand" className="mt-1 capitalize">{user.role}</Badge>
                <div className="mt-6 space-y-3 text-sm text-slate-600">
                  <p className="flex items-center gap-3 truncate"><Mail className="h-4 w-4 shrink-0 text-slate-400" /> {user.email}</p>
                  {user.phone && <p className="flex items-center gap-3"><Phone className="h-4 w-4 shrink-0 text-slate-400" /> {user.phone}</p>}
                </div>
              </div>
            </Card>

            <div className="space-y-6 lg:col-span-2">
              <Card>
                <form onSubmit={handleUpdate}>
                  <div className="border-b border-slate-100 p-6">
                    <h3 className="font-semibold text-slate-900">Contact details</h3>
                    <p className="mt-1 text-sm text-slate-500">Riders use these to coordinate your pickups and deliveries.</p>
                  </div>
                  <div className="grid gap-5 p-6 md:grid-cols-2">
                    <div>
                      <Label htmlFor="name">Full name</Label>
                      <Input id="name" value={user.name || ""} disabled />
                    </div>
                    <div>
                      <Label htmlFor="email">Email address</Label>
                      <Input id="email" value={user.email || ""} disabled />
                    </div>
                    <div>
                      <Label htmlFor="phone">Phone number</Label>
                      <Input id="phone" type="tel" placeholder="0901 234 5678" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
                    </div>
                    <div>
                      <Label htmlFor="address">Address</Label>
                      <AddressInput id="address" value={form.address} onChange={(address) => setForm((f) => ({ ...f, address }))} detectLocation placeholder="e.g. 12 Rayfield Road, Jos" />
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50/50 px-6 py-4">
                    {dirty && (
                      <Button type="button" variant="ghost" onClick={() => setForm({ phone: user.phone || "", address: user.address || "" })}>
                        Discard
                      </Button>
                    )}
                    <Button type="submit" loading={saving} disabled={!dirty}>
                      {!saving && <Save className="h-4 w-4" />} {saving ? "Saving…" : "Save changes"}
                    </Button>
                  </div>
                </form>
              </Card>

              <Card className="p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">Password & security</h3>
                      <p className="text-sm text-slate-500">Reset your password with a code sent to your email.</p>
                    </div>
                  </div>
                  <Button variant="outline" onClick={() => router.push(`/forgot-password`)}>Reset password</Button>
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-6">
                  <p className="text-sm text-slate-500">Signed in as {user.email}</p>
                  <Button variant="ghost" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={logout}>
                    <LogOut className="h-4 w-4" /> Sign out
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
