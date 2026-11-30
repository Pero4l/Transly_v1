"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Mail, Send, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Label, Textarea } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/Feedback";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";

export default function AdminBroadcastPage() {
  const { token } = useSession();
  const [form, setForm] = useState({ subject: "", messageBody: "" });
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);

  const send = async () => {
    setSending(true);
    try {
      const res = await apiFetch("/admin/broadcast", { method: "POST", body: JSON.stringify(form) }, token);
      const data = await res.json();
      if (data.success) {
        toast.success("Broadcast sent to all users");
        setForm({ subject: "", messageBody: "" });
        setConfirming(false);
      } else {
        toast.error(data.error || "Broadcast failed");
      }
    } catch {
      toast.error("Network error while sending broadcast");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <PageHeader title="Broadcast" description="Email an announcement to every registered customer and driver." />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setConfirming(true);
            }}
          >
            <div className="space-y-5 p-6">
              <div>
                <Label htmlFor="subject">Subject</Label>
                <Input id="subject" required placeholder="e.g. Holiday delivery schedule" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="body">Message</Label>
                <Textarea
                  id="body"
                  required
                  rows={10}
                  placeholder="Write your announcement…"
                  value={form.messageBody}
                  onChange={(e) => setForm({ ...form, messageBody: e.target.value })}
                  className="min-h-[240px]"
                />
                <p className="mt-1.5 text-right text-xs text-slate-400">{form.messageBody.length} characters</p>
              </div>
            </div>
            <div className="flex justify-end border-t border-slate-100 bg-slate-50/60 px-6 py-4">
              <Button type="submit" disabled={!form.subject.trim() || !form.messageBody.trim()}>
                <Send className="h-4 w-4" /> Review & send
              </Button>
            </div>
          </form>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Preview</p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Mail className="h-3.5 w-3.5" /> Transly
              </div>
              <p className="mt-2 font-semibold text-slate-900">{form.subject || "Your subject line"}</p>
              <p className="mt-2 line-clamp-6 whitespace-pre-wrap text-sm text-slate-600">{form.messageBody || "Your message will appear here."}</p>
            </div>
          </Card>
          <Card className="flex gap-3 p-5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Users className="h-[18px] w-[18px]" />
            </div>
            <p className="text-sm text-slate-600">Broadcasts go to <span className="font-semibold text-slate-900">every</span> account immediately and can&apos;t be recalled. Double-check before sending.</p>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={send}
        loading={sending}
        title="Send this broadcast?"
        description={`"${form.subject}" will be emailed to every registered customer and driver.`}
        confirmLabel="Send to everyone"
      />
    </>
  );
}
