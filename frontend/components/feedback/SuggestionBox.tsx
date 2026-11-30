"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Lightbulb } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Label, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/cn";

export const SUGGESTION_CATEGORIES = [
  { value: "app", label: "App & website" },
  { value: "delivery", label: "Deliveries" },
  { value: "food", label: "Food & menu" },
  { value: "other", label: "Something else" },
] as const;

/** Side-panel card that opens a form for sending a suggestion to the admins. */
export function SuggestionBox() {
  const { token } = useSession();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<string>("app");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const close = () => setOpen(false);

  const submit = async () => {
    if (message.trim().length < 5) {
      toast.error("Please write a little more about your suggestion.");
      return;
    }
    setSending(true);
    try {
      const res = await apiFetch("/feedback/suggestions", { method: "POST", body: JSON.stringify({ category, message }) }, token);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        toast.error(data.error || "We couldn't send your suggestion.");
        return;
      }
      toast.success("Thanks! Your suggestion was sent to the Transly team.");
      setMessage("");
      setCategory("app");
      close();
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Card className="p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Lightbulb className="h-[18px] w-[18px]" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Suggestion box</h3>
            <p className="mt-1 text-sm text-slate-500">Got an idea to make Transly better? We read every one.</p>
            <Button variant="link" className="mt-2 text-sm" onClick={() => setOpen(true)}>
              Make a suggestion →
            </Button>
          </div>
        </div>
      </Card>

      <Modal
        open={open}
        onClose={close}
        title="Make a suggestion"
        description="Your suggestion goes straight to the Transly team."
        footer={
          <>
            <Button variant="ghost" onClick={close}>Cancel</Button>
            <Button onClick={submit} loading={sending} disabled={!message.trim()}>Send suggestion</Button>
          </>
        }
      >
        <div className="space-y-5">
          <div>
            <Label>Topic</Label>
            <div className="flex flex-wrap gap-2">
              {SUGGESTION_CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setCategory(c.value)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                    category === c.value ? "border-orange-500 bg-orange-50 text-orange-800" : "border-slate-200 text-slate-600 hover:border-slate-300",
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label htmlFor="suggestion">Your suggestion</Label>
            <Textarea id="suggestion" rows={6} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="What would you like us to add or improve?" />
            <p className="mt-1.5 text-right text-xs text-slate-400">{message.length}/2000</p>
          </div>
        </div>
      </Modal>
    </>
  );
}
