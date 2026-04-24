"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bell,
  History,
  LayoutDashboard,
  MapPin,
  PersonStanding,
  Settings,
  Footprints,
  Wifi,
  WifiOff,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/alerts", label: "Alerts", icon: Bell },
  { href: "/history", label: "History", icon: History },
  { href: "/activity", label: "Activity", icon: PersonStanding },
  { href: "/location", label: "Location", icon: MapPin },
  { href: "/settings", label: "Settings", icon: Settings },
];

export interface NavbarProps {
  connected?: boolean;
  className?: string;
}

function ConnectionBadge({ connected }: { connected: boolean }) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold",
        connected
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-rose-200 bg-rose-50 text-rose-700",
      )}
    >
      {connected ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />}
      {connected ? "Live feed" : "Offline"}
    </div>
  );
}

export function Navbar({ connected = false, className }: NavbarProps) {
  const pathname = usePathname();

  return (
    <>
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden w-72 p-5 lg:block",
          className,
        )}
      >
        <div className="panel-surface flex h-full flex-col gap-6 p-5 overflow-y-auto overflow-x-hidden no-scrollbar">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/12 text-primary">
              <Footprints className="size-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-muted-foreground">
                Smart IoT Shoe
              </p>
              <p className="text-xl font-semibold text-foreground">
                Clinical Monitor
              </p>
            </div>
          </Link>

          <div className="rounded-3xl border border-border/70 bg-secondary/70 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Device status
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Wearer-first dashboard for live comfort, safety, and device health.
                </p>
              </div>
              <Activity className="size-4 text-primary" />
            </div>
            <div className="mt-4">
              <ConnectionBadge connected={connected} />
            </div>
          </div>

          <nav className="space-y-2" aria-label="Primary">
            {navItems.map(({ href, label, icon: Icon }) => {
              const isActive =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-all",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-[0_10px_26px_rgba(13,148,136,0.24)]"
                      : "text-muted-foreground hover:bg-white/80 hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto rounded-3xl border border-primary/10 bg-[linear-gradient(135deg,rgba(20,184,166,0.12),rgba(255,255,255,0.6))] p-4">
            <p className="text-sm font-semibold text-foreground">
              Daily focus
            </p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Start on the dashboard, review progress in activity, then audit alerts and history only when needed.
            </p>
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-40 border-b border-white/60 bg-background/80 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/12 text-primary">
              <Footprints className="size-[18px]" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                Smart IoT Shoe
              </p>
              <p className="text-base font-semibold text-foreground">
                Monitor
              </p>
            </div>
          </Link>
          <ConnectionBadge connected={connected} />
        </div>
      </header>

      <nav className="fixed inset-x-4 bottom-4 z-50 lg:hidden" aria-label="Mobile">
        <div className="panel-surface mx-auto grid max-w-xl grid-cols-6 gap-1 px-2 py-2">
          {navItems.map(({ href, label, icon: Icon }) => {
            const isActive =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-semibold transition-all duration-300",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                    : "text-muted-foreground hover:bg-secondary/80 hover:text-foreground",
                )}
              >
                <Icon className="size-4" />
                <span className="truncate">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
