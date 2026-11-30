import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import { Toaster } from "sonner";
import "./globals.css";

import { ChatWidget } from "@/components/chat/ChatWidget";
import { SessionProvider } from "@/lib/sessionContext";
import { GoogleMapsProvider } from "@/components/providers/GoogleMapsProvider";
import { GoogleAuthProvider } from "@/components/auth/GoogleAuthProvider";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "Transly — Fast, reliable deliveries in Jos",
    template: "%s · Transly",
  },
  description: "Send packages and order food across Jos with live tracking, verified riders and transparent pricing.",
};

export const viewport: Viewport = {
  themeColor: "#ea580c",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`}>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        {/* Silence noisy logs in production */}
        <Script
          id="suppress-logs"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
                console.log = () => {};
                console.debug = () => {};
                console.info = () => {};
              }
            `,
          }}
        />

        <GoogleAuthProvider>
          <SessionProvider>
            <GoogleMapsProvider>
              <Toaster
                position="top-center"
                richColors
                closeButton
                toastOptions={{ className: "!rounded-xl !font-sans !shadow-lg" }}
              />
              <main className="flex flex-1 flex-col">{children}</main>
              <ChatWidget />
            </GoogleMapsProvider>
          </SessionProvider>
        </GoogleAuthProvider>
      </body>
    </html>
  );
}
