"use client";

import { useMemo, useState } from "react";
import { Bell, Filter, MapPin, ShieldAlert, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAlerts } from "@/hooks/useAlerts";
import { alertTypeLabel } from "@/lib/thresholds";
import type { AlertSeverity } from "@/types/shoe";

function SummaryCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="panel-subtle p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-3 font-mono text-2xl font-semibold text-foreground">
        {value}
      </p>
    </div>
  );
}

export default function AlertsPage() {
  const { alerts, clearAlerts, filterBySeverity } = useAlerts();
  const [filter, setFilter] = useState<AlertSeverity | "all">("all");

  const filteredAlerts = filterBySeverity(filter);
  const warningCount = useMemo(
    () => alerts.filter((alert) => alert.severity === "warning").length,
    [alerts],
  );
  const dangerCount = useMemo(
    () => alerts.filter((alert) => alert.severity === "danger").length,
    [alerts],
  );

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <PageHeader
        eyebrow="Alert review"
        title="Alert history"
        description="Inspect recent safety and environment alerts, switch between severity views, and review any captured location context."
        icon={<ShieldAlert className="size-5" />}
        action={
          <Button
            variant="destructive"
            size="lg"
            onClick={clearAlerts}
            disabled={alerts.length === 0}
            className="gap-2 rounded-full px-4"
          >
            <Trash2 className="size-4" />
            Clear all
          </Button>
        }
      />

      <section className="grid gap-4 md:grid-cols-3">
        <SummaryCard label="Total alerts" value={alerts.length.toString()} />
        <SummaryCard label="Warnings" value={warningCount.toString()} />
        <SummaryCard label="Danger" value={dangerCount.toString()} />
      </section>

      <section className="panel-surface p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground">Filters</p>
            <p className="text-sm text-muted-foreground">
              Narrow the timeline by severity without changing the stored history.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-full border border-border/70 bg-secondary/70 px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              <Filter className="size-3.5" />
              Severity
            </div>
            {(["all", "warning", "danger"] as const).map((severity) => (
              <button
                key={severity}
                onClick={() => setFilter(severity)}
                className={[
                  "rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                  filter === severity
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border/70 bg-white/70 text-muted-foreground hover:bg-secondary/80 hover:text-foreground",
                ].join(" ")}
              >
                {severity === "all"
                  ? "All alerts"
                  : severity === "warning"
                    ? "Warnings"
                    : "Danger"}
              </button>
            ))}
          </div>
        </div>
      </section>

      {filteredAlerts.length === 0 ? (
        <div className="panel-surface flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
          <div className="flex size-16 items-center justify-center rounded-3xl bg-secondary text-muted-foreground">
            <Bell className="size-7" />
          </div>
          <div>
            <p className="text-lg font-semibold text-foreground">No alerts found</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {filter === "all"
                ? "The system has not recorded any alerts yet."
                : `There are currently no ${filter} entries in the stored alert timeline.`}
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="panel-surface hidden overflow-hidden p-2 lg:block">
            <Table>
              <TableHeader>
                <TableRow className="border-border/60 hover:bg-transparent">
                  <TableHead className="px-4 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                    Time
                  </TableHead>
                  <TableHead className="px-4 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                    Alert
                  </TableHead>
                  <TableHead className="px-4 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                    Value
                  </TableHead>
                  <TableHead className="px-4 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                    Location
                  </TableHead>
                  <TableHead className="px-4 text-right text-xs uppercase tracking-[0.18em] text-muted-foreground">
                    Severity
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAlerts.map((alert) => (
                  <TableRow
                    key={alert.id}
                    className="border-border/40 hover:bg-secondary/40"
                  >
                    <TableCell className="px-4 py-4 font-mono text-xs text-muted-foreground">
                      {new Date(alert.timestamp).toLocaleTimeString("en-GB", {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                      <span className="mt-1 block text-[11px] text-muted-foreground/80">
                        {new Date(alert.timestamp).toLocaleDateString()}
                      </span>
                    </TableCell>
                    <TableCell className="px-4 py-4 text-sm font-semibold text-foreground">
                      {alertTypeLabel(alert.type)}
                    </TableCell>
                    <TableCell className="px-4 py-4 font-mono text-sm text-foreground">
                      {alert.value}
                    </TableCell>
                    <TableCell className="px-4 py-4 text-sm text-muted-foreground">
                      {alert.location ? (
                        <a
                          href={`https://maps.google.com/?q=${alert.location.lat},${alert.location.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-white/70 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-secondary/80"
                        >
                          <MapPin className="size-3.5" />
                          {alert.location.lat.toFixed(2)}, {alert.location.lng.toFixed(2)}
                        </a>
                      ) : (
                        "No location"
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-4 text-right">
                      <StatusBadge
                        variant={alert.severity === "danger" ? "danger" : "warn"}
                        label={alert.severity}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="grid gap-4 lg:hidden">
            {filteredAlerts.map((alert) => (
              <div key={alert.id} className="panel-surface p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {alertTypeLabel(alert.type)}
                    </p>
                    <p className="mt-1 font-mono text-lg font-semibold text-foreground">
                      {alert.value}
                    </p>
                  </div>
                  <StatusBadge
                    variant={alert.severity === "danger" ? "danger" : "warn"}
                    label={alert.severity}
                  />
                </div>
                <div className="mt-4 grid gap-3 text-sm text-muted-foreground sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Time
                    </p>
                    <p className="mt-1 font-mono text-foreground">
                      {new Date(alert.timestamp).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Location
                    </p>
                    {alert.location ? (
                      <a
                        href={`https://maps.google.com/?q=${alert.location.lat},${alert.location.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1.5 text-primary"
                      >
                        <MapPin className="size-3.5" />
                        {alert.location.lat.toFixed(2)}, {alert.location.lng.toFixed(2)}
                      </a>
                    ) : (
                      <p className="mt-1 text-foreground">No location</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
