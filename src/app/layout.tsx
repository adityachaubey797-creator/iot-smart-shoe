import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Manrope } from "next/font/google";
import { PWARegister } from "@/components/PWARegister";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const viewport: Viewport = {
  themeColor: "#0f766e",
};

export const metadata: Metadata = {
  title: "Smart IoT Shoe Dashboard",
  description:
    "Real-time sensor monitoring dashboard for ESP32-powered smart shoe. Track body temperature, heart rate, obstacle detection, fall alerts, and more.",
  keywords: [
    "IoT",
    "ESP32",
    "smart shoe",
    "sensor dashboard",
    "wearable",
    "health monitoring",
  ],
  manifest: "/manifest.json",
  icons: [
    { rel: "apple-touch-icon", url: "/icon-192.png", sizes: "192x192" },
    { rel: "icon", url: "/icon-512.png", sizes: "512x512", type: "image/png" },
  ],
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Smart IoT Shoe",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground selection:bg-primary/15 selection:text-foreground">
        <PWARegister />
        <div className="pointer-events-none fixed inset-0 -z-20 bg-[radial-gradient(circle_at_top_left,_rgba(13,148,136,0.16),_transparent_32%),radial-gradient(circle_at_top_right,_rgba(34,197,94,0.08),_transparent_26%),linear-gradient(180deg,_rgba(248,250,252,0.96),_rgba(236,244,245,0.9))]" />
        <div className="pointer-events-none fixed inset-0 -z-10 bg-[linear-gradient(rgba(148,163,184,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.08)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:radial-gradient(circle_at_center,black,transparent_92%)]" />
        {children}
      </body>
    </html>
  );
}
