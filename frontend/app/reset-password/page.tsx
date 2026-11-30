"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { AuthShell } from "@/components/auth/AuthShell";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Spinner } from "@/components/ui/Feedback";
import { apiFetch } from "@/lib/api";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const emailParam = searchParams.get("email");
    if (emailParam) setEmail(emailParam);
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch("/auth/reset-password", { method: "POST", body: JSON.stringify({ email, otp, password }) });
      const data = await res.json();
      if (data.success) {
        toast.success("Password updated. Please sign in.");
        router.push("/login");
      } else {
        toast.error(data.error || "Couldn't reset password");
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {!searchParams.get("email") && (
        <div>
          <Label htmlFor="email">Email address</Label>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
      )}
      <div>
        <Label htmlFor="otp">Reset code</Label>
        <Input
          id="otp"
          inputMode="text"
          autoComplete="one-time-code"
          placeholder="AB34EF"
          value={otp}
          onChange={(e) => setOtp(e.target.value.toUpperCase())}
          required
          maxLength={6}
          className="h-14 text-center font-mono text-xl font-semibold uppercase tracking-[0.5em]"
        />
      </div>
      <div>
        <Label htmlFor="password">New password</Label>
        <PasswordInput id="password" autoComplete="new-password" placeholder="At least 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
      </div>
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        {loading ? "Updating…" : "Update password"}
      </Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Enter the code we emailed you along with your new password."
      footer={
        <Link href="/login" className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-orange-600">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      }
    >
      <Suspense fallback={<Spinner />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
