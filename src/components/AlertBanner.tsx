"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { AlertTriangle, X } from "lucide-react";

/**
 * Props for the AlertBanner component.
 */
export interface AlertBannerProps {
  /** Array of alert message strings to display */
  messages: string[];
  /** Severity controls the banner color scheme */
  severity: "warning" | "danger";
  /** Additional CSS classes */
  className?: string;
}

/**
 * Dismissible full-width alert banner displayed at the top of the dashboard.
 *
 * Shows combined alert messages when any danger condition is active.
 * Renders nothing if messages array is empty or banner is dismissed.
 * Reappears automatically when new messages are different from dismissed set.
 *
 * @param props - AlertBannerProps
 * @returns A full-width alert bar or null if no alerts / dismissed
 *
 * @example
 * ```tsx
 * <AlertBanner
 *   messages={["High temperature: 38.2°C", "Fall detected!"]}
 *   severity="danger"
 * />
 * ```
 */
export function AlertBanner({
  messages,
  severity,
  className,
}: AlertBannerProps) {
  const [dismissed, setDismissed] = useState<string | null>(null);
  const key = messages.join("|");

  if (messages.length === 0) return null;
  if (dismissed === key) return null;

  return (
    <div
      role="alert"
      className={cn(
        "panel-subtle flex items-start gap-3 px-4 py-3 text-sm font-medium animate-in slide-in-from-top-2 duration-300",
        severity === "danger" &&
          "border-rose-200/80 bg-rose-50/90 text-rose-700",
        severity === "warning" &&
          "border-amber-200/80 bg-amber-50/90 text-amber-700",
        className,
      )}
    >
      <AlertTriangle
        className={cn(
          "mt-0.5 h-5 w-5 shrink-0 animate-pulse",
          severity === "danger" ? "text-rose-500" : "text-amber-500",
        )}
      />
      <span className="flex-1 leading-6">{messages.join(" • ")}</span>
      <button
        onClick={() => setDismissed(key)}
        className={cn(
          "rounded-lg p-1 transition-colors",
          severity === "danger" ? "hover:bg-rose-500/20" : "hover:bg-amber-500/20",
        )}
        aria-label="Dismiss alert"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
