"use client";

import { Navbar } from "@/components/layout/Navbar";
import { NotificationsView } from "@/components/notifications/NotificationsView";

export default function NotificationsPage() {
  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <Navbar />
      <div className="px-4 pt-8 sm:px-6 lg:pt-10">
        <NotificationsView />
      </div>
    </div>
  );
}
