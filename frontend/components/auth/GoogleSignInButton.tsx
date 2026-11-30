"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useGoogleLogin } from "@react-oauth/google";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { apiFetch } from "@/lib/api";
import { useSession } from "@/lib/sessionContext";
import { useGoogleEnabled } from "./GoogleAuthProvider";

export const homeForRole = (role?: string) =>
  role === "admin" ? "/admin" : role === "driver" ? "/driver" : "/dashboard";

export const persistToken = (token?: string) => {
  if (!token) return;
  localStorage.setItem("transly_token", token);
  document.cookie = `transly_token=${token}; path=/; max-age=604800; SameSite=Lax`;
};

function GoogleIcon() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden>
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

function GoogleButtonInner({ label, disabled }: { label: string; disabled?: boolean }) {
  const { refreshSession } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const login = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setLoading(true);
      try {
        const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
        });
        const profile = await profileRes.json();

        const res = await apiFetch("/auth/google", {
          method: "POST",
          body: JSON.stringify({ name: profile.name, email: profile.email, googleId: profile.sub, image: profile.picture }),
        });
        const data = await res.json();
        if (!data.success) {
          toast.error(data.error || "Google sign-in failed");
          return;
        }
        persistToken(data.token);
        const target = homeForRole(data.user?.role);
        router.replace(target);
        refreshSession();
        toast.success("Signed in with Google");
        // Fallback for iOS Safari where client navigation occasionally stalls
        setTimeout(() => {
          if (window.location.pathname !== target) window.location.replace(target);
        }, 1500);
      } catch {
        toast.error("Network error during Google sign-in");
      } finally {
        setLoading(false);
      }
    },
    onError: () => toast.error("Google sign-in was cancelled or failed"),
  });

  return (
    <Button variant="outline" size="lg" type="button" className="w-full" onClick={() => login()} loading={loading} disabled={disabled}>
      {!loading && <GoogleIcon />}
      {label}
    </Button>
  );
}

/** Renders a Google sign-in button with a divider, or nothing when Google OAuth isn't configured. */
export function GoogleSignInButton({ label = "Continue with Google", disabled }: { label?: string; disabled?: boolean }) {
  const enabled = useGoogleEnabled();
  if (!enabled) return null;
  return (
    <>
      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-slate-200" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-white px-3 text-xs font-medium text-slate-400">or</span>
        </div>
      </div>
      <GoogleButtonInner label={label} disabled={disabled} />
    </>
  );
}
