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
import { GoogleSignInButton, homeForRole, persistToken } from "@/components/auth/GoogleSignInButton";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";

export default function LoginPage() {
  const { refreshSession } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!data.success) {
        const msg = data.error || "Incorrect email or password";
        setError(msg);
        toast.error(msg);
        return;
      }

      persistToken(data.token);
      await refreshSession();
      const target = homeForRole(data.user?.role);
      router.push(target);
      toast.success("Welcome back!");
      // Reliable routing fallback for iOS/mobile
      setTimeout(() => {
        if (window.location.pathname !== target) window.location.replace(target);
      }, 2000);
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
      title="Welcome back"
      subtitle="Sign in to manage your deliveries and orders."
      footer={
        <>
          New to Transly?{" "}
          <Link href="/signup" className="font-semibold text-orange-600 hover:text-orange-700">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleLogin} className="space-y-5">
        <FormError message={error} />
        <div>
          <Label htmlFor="email">Email address</Label>
          <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <Label htmlFor="password" className="mb-0">Password</Label>
            <Link href="/forgot-password" className="text-xs font-semibold text-orange-600 hover:text-orange-700">
              Forgot password?
            </Link>
          </div>
          <PasswordInput id="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          {loading ? "Signing in…" : <>Sign in <ArrowRight className="h-4 w-4" /></>}
        </Button>
      </form>
      <GoogleSignInButton disabled={loading} />
    </AuthShell>
  );
}
