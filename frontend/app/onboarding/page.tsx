"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { AddressInput } from "@/components/ui/AddressInput";
import { AuthShell } from "@/components/auth/AuthShell";
import { Spinner } from "@/components/ui/Feedback";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";

export default function OnboardingPage() {
  const { user, token, loading: sessionLoading, refreshSession, setUserData } = useSession();
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (sessionLoading) return;
    if (!user) {
      router.push("/login");
      return;
    }
    if (user.phone && user.address) {
      router.push("/dashboard");
      return;
    }
    setPhone(user.phone || "");
    setAddress(user.address || "");
  }, [user, sessionLoading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const previous = user ? { ...user } : null;
    try {
      setUserData({ phone, address });
      const res = await apiFetch("/auth/profile", { method: "PUT", body: JSON.stringify({ phone, address }) }, token);
      const data = await res.json();
      if (data.success) {
        toast.success("You're all set!");
        await refreshSession();
        window.location.href = "/request";
      } else {
        if (previous) setUserData(previous);
        toast.error(data.error || "We couldn't save your details.");
      }
    } catch {
      if (previous) setUserData(previous);
      toast.error("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (sessionLoading || !user) return <Spinner className="min-h-screen" />;

  return (
    <AuthShell title="One last step" subtitle="We need a phone number and address so riders can reach you for pickups and deliveries.">
      <div className="mb-6 flex items-center gap-2">
        <div className="h-1.5 flex-1 rounded-full bg-orange-600" />
        <div className="h-1.5 flex-1 rounded-full bg-orange-600" />
        <div className="h-1.5 flex-1 rounded-full bg-orange-200" />
      </div>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <Label htmlFor="phone">Phone number</Label>
          <Input id="phone" type="tel" autoComplete="tel" placeholder="0901 234 5678" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        </div>
        <div>
          <Label htmlFor="address">Home or business address</Label>
          <AddressInput id="address" value={address} onChange={setAddress} detectLocation required placeholder="e.g. 12 Rayfield Road, Jos" />
        </div>
        <Button type="submit" size="lg" className="w-full" loading={saving}>
          {saving ? "Saving…" : <>Continue <ArrowRight className="h-4 w-4" /></>}
        </Button>
      </form>
    </AuthShell>
  );
}
