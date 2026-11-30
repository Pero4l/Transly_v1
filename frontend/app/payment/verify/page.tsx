"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/cn";

type Status = "loading" | "success" | "error" | "already_verified";

const VIEWS: Record<Status, { icon: typeof CheckCircle2; tone: string; title: string }> = {
  loading: { icon: Loader2, tone: "bg-orange-50 text-orange-600", title: "Confirming your payment" },
  success: { icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-600", title: "Payment successful" },
  already_verified: { icon: CheckCircle2, tone: "bg-sky-50 text-sky-600", title: "Payment already confirmed" },
  error: { icon: XCircle, tone: "bg-red-50 text-red-600", title: "We couldn't confirm your payment" },
};

function VerificationContent() {
  const router = useRouter();
  const reference = useSearchParams().get("reference");
  const [status, setStatus] = useState<Status>(reference ? "loading" : "error");
  const [message, setMessage] = useState(
    reference ? "This only takes a moment — please don't close this page." : "No transaction reference was provided.",
  );

  useEffect(() => {
    if (!reference) return;
    apiFetch("/payment/verify", { method: "POST", body: JSON.stringify({ reference }) })
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) {
          setStatus("error");
          setMessage(data.error || "The payment could not be verified.");
        } else if (data.message === "Payment was already verified and processed.") {
          setStatus("already_verified");
          setMessage("This transaction was confirmed earlier. Nothing else to do.");
        } else {
          setStatus("success");
          setMessage("Thanks! Your order is confirmed and will be dispatched shortly.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("A network error occurred while confirming your payment.");
      });
  }, [reference]);

  const { icon: Icon, tone, title } = VIEWS[status];

  return (
    <Card className="w-full max-w-md p-10 text-center animate-fade-up">
      <div className={cn("mx-auto flex h-16 w-16 items-center justify-center rounded-2xl", tone)}>
        <Icon className={cn("h-8 w-8", status === "loading" && "animate-spin")} />
      </div>
      <h1 className="mt-6 text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
      <p className="mt-2 text-slate-500">{message}</p>
      {reference && status !== "loading" && <p className="mt-4 font-mono text-xs text-slate-400">Ref: {reference}</p>}
      {status !== "loading" && (
        <div className="mt-8 flex flex-col gap-2">
          <Button size="lg" onClick={() => router.push("/dashboard")}>Go to dashboard</Button>
          {status === "error" && (
            <Button size="lg" variant="outline" onClick={() => router.push("/chat")}>Contact support</Button>
          )}
        </div>
      )}
    </Card>
  );
}

export default function VerificationPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="flex justify-center px-4 py-16 sm:py-24">
        <Suspense fallback={<Loader2 className="h-8 w-8 animate-spin text-orange-600" />}>
          <VerificationContent />
        </Suspense>
      </main>
    </div>
  );
}
