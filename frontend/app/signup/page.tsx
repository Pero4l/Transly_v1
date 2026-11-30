"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { AuthShell, FormError } from "@/components/auth/AuthShell";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { apiFetch } from "@/lib/api";

export default function SignupPage() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const res = await apiFetch("/auth/register", { method: "POST", body: JSON.stringify(form) });
      const data = await res.json();

      if (!data.success) {
        const msg = data.error || "Sign up failed";
        setError(msg);
        toast.error(msg);
        return;
      }
      toast.success("Account created — please sign in.");
      router.push("/login");
    } catch {
      const msg = "Network error. Please check your connection and try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Send packages and order food across Jos in minutes."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-orange-600 hover:text-orange-700">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSignup} className="space-y-5">
        <FormError message={error} />
        <div>
          <Label htmlFor="name">Full name</Label>
          <Input id="name" autoComplete="name" placeholder="Jane Doe" value={form.name} onChange={set("name")} required />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set("email")} required />
          </div>
          <div>
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" type="tel" autoComplete="tel" placeholder="0901 234 5678" value={form.phone} onChange={set("phone")} required />
          </div>
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <PasswordInput id="password" autoComplete="new-password" placeholder="At least 6 characters" value={form.password} onChange={set("password")} required />
        </div>
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          {loading ? "Creating account…" : <>Create account <ArrowRight className="h-4 w-4" /></>}
        </Button>
        <p className="text-center text-xs text-slate-400">
          By creating an account you agree to our terms of service and privacy policy.
        </p>
      </form>
      <GoogleSignInButton label="Sign up with Google" disabled={loading} />
    </AuthShell>
  );
}
