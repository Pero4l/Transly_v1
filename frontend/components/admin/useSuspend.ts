"use client";

import { useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Person = any;

/** Confirm-then-toggle suspension for a user, updating the caller's list on success. */
export function useSuspend(token: string | null, update: (id: string, is_suspended: boolean) => void) {
  const [target, setTarget] = useState<Person>(null);
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    if (!target) return;
    setBusy(true);
    try {
      const res = await apiFetch(`/admin/users/${target.id}/suspend`, { method: "PUT" }, token);
      const data = await res.json();
      if (data.success) {
        update(target.id, data.is_suspended);
        toast.success(data.is_suspended ? `${target.name} has been suspended` : `${target.name} has been reactivated`);
        setTarget(null);
      } else {
        toast.error(data.error || "Couldn't update account");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setBusy(false);
    }
  };

  return { target, ask: setTarget, cancel: () => setTarget(null), confirm, busy };
}
