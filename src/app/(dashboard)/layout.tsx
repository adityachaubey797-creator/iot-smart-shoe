"use client";

import { Navbar } from "@/components/Navbar";
import { useShoeData } from "@/hooks/useShoeData";

/**
 * Dashboard layout wrapping all pages with the Navbar.
 * Passes connection status to the navbar for live indicator.
 */
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { connected } = useShoeData(2000);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar connected={connected} />
      <main className="mx-auto min-h-screen max-w-[1600px] px-4 pb-28 pt-5 sm:px-6 sm:pb-32 lg:px-8 lg:pb-10 lg:pl-[20rem] lg:pt-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
