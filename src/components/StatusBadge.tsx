"use client";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

/**
 * Props for the StatusBadge component.
 */
export interface StatusBadgeProps {
  /** Visual variant: "ok" (green), "warn" (amber), or "danger" (red) */
  variant: "ok" | "warn" | "danger";
  /** Label text displayed inside the badge */
  label: string;
  /** Optional pulsing animation for active alerts */
  pulse?: boolean;
  /** Additional CSS classes */
  className?: string;
}

/**
 * A color-coded badge indicating sensor status.
 *
 * Used throughout the dashboard to show at-a-glance sensor health.
 * Supports three variants with distinct color schemes:
 * - `ok`     — green background, indicates normal readings
 * - `warn`   — amber background, indicates attention needed
 * - `danger` — red background, indicates critical condition
 *
 * @param props - StatusBadgeProps
 * @returns A styled Badge element
 *
 * @example
 * ```tsx
 * <StatusBadge variant="ok" label="Normal" />
 * <StatusBadge variant="danger" label="FALL!" pulse />
 * ```
 */
export function StatusBadge({
  variant,
  label,
  pulse,
  className,
}: StatusBadgeProps) {
  return (
    <Badge
      className={cn(
        "rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-[0.2em] uppercase shadow-none",
        variant === "ok" && "border-emerald-200 bg-emerald-50 text-emerald-700",
        variant === "warn" && "border-amber-200 bg-amber-50 text-amber-700",
        variant === "danger" && "border-rose-200 bg-rose-50 text-rose-700",
        pulse && "animate-pulse",
        className,
      )}
    >
      {label}
    </Badge>
  );
}
