"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Clock, Mail, Phone } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Card } from "@/components/ui/Card";
import { ChatThread } from "@/components/chat/ChatThread";
import { useSession } from "@/lib/sessionContext";
import { useSupportChat } from "@/lib/useSupportChat";

export default function ChatPage() {
  const { user, loading: sessionLoading } = useSession();
  const router = useRouter();
  const chat = useSupportChat(!!user && user.role !== "admin");

  useEffect(() => {
    if (sessionLoading) return;
    if (!user) router.push("/login");
    else if (user.role === "admin") router.push("/admin/chat");
  }, [sessionLoading, user, router]);

  return (
    <div className="flex h-dvh flex-col bg-slate-50">
      <Navbar />
      <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 gap-6 px-0 py-0 sm:px-6 sm:py-6">
        <Card className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-none border-x-0 sm:rounded-2xl sm:border-x">
          <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-orange-600 font-bold text-white">
              T
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-white" />
            </div>
            <div>
              <h1 className="font-semibold text-slate-900">Transly Support</h1>
              <p className="text-xs text-emerald-600">Online · usually replies in minutes</p>
            </div>
          </div>
          <ChatThread
            messages={chat.messages}
            selfId={chat.userId}
            loading={chat.loading || sessionLoading}
            error={chat.error}
            onSend={chat.send}
            disabled={!chat.ready}
            emptyText="Ask about a delivery, a payment, or anything else — a member of our team will reply here."
          />
        </Card>

        <aside className="hidden w-72 shrink-0 space-y-4 lg:block">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900">Other ways to reach us</h2>
            <div className="mt-4 space-y-3 text-sm">
              <a href="tel:+234907923637" className="flex items-center gap-3 text-slate-600 hover:text-orange-600">
                <Phone className="h-4 w-4 text-slate-400" /> +234 907 923 637
              </a>
              <a href="mailto:translynigeria@gmail.com" className="flex items-center gap-3 text-slate-600 hover:text-orange-600">
                <Mail className="h-4 w-4 text-slate-400" /> translynigeria@gmail.com
              </a>
              <p className="flex items-center gap-3 text-slate-600">
                <Clock className="h-4 w-4 text-slate-400" /> Support available 24/7
              </p>
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900">Tip</h2>
            <p className="mt-2 text-sm text-slate-500">Include your tracking number so we can help you faster.</p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
