"use client";

import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import type { ReactNode } from "react";
import { motion } from "framer-motion";

/**
 * Props for the SensorCard component.
 */
export interface SensorCardProps {
  /** Sensor label (e.g. "Body Temperature") */
  label: string;
  /** Primary sensor value to display (e.g. "36.5") */
  value: string | number;
  /** Unit string (e.g. "°C", "cm", "%") */
  unit?: string;
  /** Icon rendered at the top of the card */
  icon?: ReactNode;
  /** Card border/accent color — maps to status */
  color?: "green" | "amber" | "red" | "blue" | "default";
  /** Whether the card should flash (for critical alerts like fall) */
  flash?: boolean;
  /** Optional additional content rendered below the value (badges, bars, etc.) */
  children?: ReactNode;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Reusable sensor data display card for the IoT dashboard.
 *
 * Renders a dark-themed card with icon, label, monospace value, and optional status indicator.
 * Designed for isolation — no page-specific coupling, ready for React Native conversion.
 *
 * Color variants add a subtle left border accent:
 * - `green`   — normal/healthy readings
 * - `amber`   — warning condition
 * - `red`     — danger/critical condition
 * - `blue`    — informational
 * - `default` — neutral gray
 *
 * @param props - SensorCardProps
 * @returns A styled Card element
 *
 * @example
 * ```tsx
 * <SensorCard
 *   label="Body Temperature"
 *   value="36.5"
 *   unit="°C"
 *   icon={<Thermometer />}
 *   color="green"
 * >
 *   <StatusBadge variant="ok" label="Normal" />
 * </SensorCard>
 * ```
 */
export function SensorCard({
  label,
  value,
  unit,
  icon,
  color = "default",
  flash = false,
  children,
  className,
}: SensorCardProps) {
  const isSolid = color !== "default";

  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
    >
      <Card
        className={cn(
          "relative overflow-hidden rounded-[1.75rem] border transition-all duration-300",
          !isSolid &&
            "border-white/80 bg-white/80 shadow-[0_16px_36px_rgba(15,23,42,0.06)] backdrop-blur-xl",
          color === "green" &&
            "border-emerald-200 bg-[linear-gradient(135deg,rgba(236,253,245,0.96),rgba(255,255,255,0.92))] text-foreground shadow-[0_18px_40px_rgba(16,185,129,0.12)]",
          color === "amber" &&
            "border-amber-200 bg-[linear-gradient(135deg,rgba(255,251,235,0.96),rgba(255,255,255,0.92))] text-foreground shadow-[0_18px_40px_rgba(245,158,11,0.12)]",
          color === "red" &&
            "border-rose-200 bg-[linear-gradient(135deg,rgba(255,241,242,0.96),rgba(255,255,255,0.92))] text-foreground shadow-[0_18px_40px_rgba(244,63,94,0.14)]",
          color === "blue" &&
            "border-cyan-200 bg-[linear-gradient(135deg,rgba(236,254,255,0.96),rgba(255,255,255,0.92))] text-foreground shadow-[0_18px_40px_rgba(6,182,212,0.12)]",
          flash && "animate-pulse ring-4 ring-rose-200",
          className,
        )}
      >
        <CardContent className="relative space-y-3 p-5">
          {/* Header: icon + label */}
          <div className="flex items-center gap-3">
            {icon && (
              <div
                className={cn(
                  "flex items-center justify-center rounded-2xl p-2",
                  isSolid
                    ? "bg-white/80 text-primary"
                    : "bg-primary/10 text-primary"
                )}
              >
                {icon}
              </div>
            )}
            <span
              className={cn(
                "text-[11px] font-semibold uppercase tracking-[0.22em]",
                isSolid ? "text-muted-foreground" : "text-muted-foreground/80",
              )}
            >
              {label}
            </span>
          </div>

          {/* Value display */}
          <div className="flex items-baseline gap-1.5 pt-1">
            <span
              className={cn(
                "font-mono text-4xl font-extrabold tracking-tighter",
                isSolid ? "text-foreground drop-shadow-sm" : "text-foreground drop-shadow-sm",
              )}
            >
              {value}
            </span>
            {unit && (
              <span
                className={cn(
                  "text-sm font-medium",
                  isSolid ? "text-muted-foreground" : "text-muted-foreground",
                )}
              >
                {unit}
              </span>
            )}
          </div>

          {/* Optional additional content (badges, progress bars, etc.) */}
          {children && <div className="pt-2">{children}</div>}
        </CardContent>
      </Card>
    </motion.div>
  );
}
