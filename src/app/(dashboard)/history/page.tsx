"use client";

import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Clock,
  Download,
  Heart,
  PersonStanding,
  Ruler,
  Thermometer,
  ThermometerSun,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { useHistory, MAX_READINGS } from "@/hooks/useHistory";
import { useSettings } from "@/hooks/useSettings";
import { useShoeData } from "@/hooks/useShoeData";
import { useSteps } from "@/hooks/useSteps";

function useChartReady() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return ready;
}

function HistorySummaryCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="panel-subtle p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-3 font-mono text-2xl font-semibold text-foreground">
        {value}
      </p>
      <p className="mt-2 text-sm text-muted-foreground">{detail}</p>
    </div>
  );
}

function ChartCard({
  title,
  icon: Icon,
  accentClass,
  children,
}: {
  title: string;
  icon: LucideIcon;
  accentClass: string;
  children: React.ReactNode;
}) {
  const ready = useChartReady();

  return (
    <div className="panel-surface min-w-0 p-5">
      <div className="flex items-center gap-3">
        <div className={accentClass}>
          <Icon className="size-4" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          <p className="text-sm text-muted-foreground">
            Rolling telemetry from the most recent in-memory samples.
          </p>
        </div>
      </div>
      <div className="mt-5 h-[220px] min-w-0">
        {ready ? (
          children
        ) : (
          <div className="h-full rounded-[1.5rem] bg-secondary/70" />
        )}
      </div>
    </div>
  );
}

export default function HistoryPage() {
  const { data, lastUpdated } = useShoeData(1000);
  const { readings, appendReading } = useHistory();
  const { settings } = useSettings();
  const { steps, appendStep } = useSteps(settings);

  useEffect(() => {
    if (!data) return;
    appendStep(data);
    appendReading(data, steps);
  }, [appendReading, appendStep, data, steps]);

  const commonAxisProps = {
    stroke: "#94a3b8",
    tick: { fill: "#64748b", fontSize: 11 },
    tickLine: false,
    axisLine: false,
  };

  const tooltipStyle = {
    contentStyle: {
      backgroundColor: "rgba(255,255,255,0.96)",
      border: "1px solid rgba(203,213,225,0.9)",
      borderRadius: "18px",
      fontSize: "12px",
      padding: "8px 12px",
      boxShadow: "0 18px 40px rgba(15,23,42,0.10)",
      backdropFilter: "blur(12px)",
    },
    labelStyle: { color: "#64748b" },
    itemStyle: { color: "#0f172a", fontWeight: 600 },
  };

  const handleExportCSV = () => {
    if (readings.length === 0) return;

    const headers = [
      "time",
      "bodyTemp",
      "envTemp",
      "distance",
      "heart",
      "steps",
    ];
    const csvRows = [
      headers.join(","),
      ...readings.map((reading) =>
        [
          reading.time,
          reading.bodyTemp,
          reading.envTemp,
          reading.distance,
          reading.heart,
          reading.steps,
        ].join(","),
      ),
    ];

    const blob = new Blob([csvRows.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `shoe-history-${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <PageHeader
        eyebrow="Telemetry archive"
        title="Sensor history"
        description="Review the latest rolling telemetry buffer, compare trends, and export the current chart window as CSV."
        icon={<Clock className="size-5" />}
        action={
          <Button
            onClick={handleExportCSV}
            disabled={readings.length === 0}
            className="gap-2 rounded-full px-4"
          >
            <Download className="size-4" />
            Export CSV
          </Button>
        }
      />

      <section className="grid gap-4 md:grid-cols-3">
        <HistorySummaryCard
          label="Buffered samples"
          value={`${readings.length}/${MAX_READINGS}`}
          detail="Kept in browser memory for quick inspection and CSV export."
        />
        <HistorySummaryCard
          label="Latest sync"
          value={lastUpdated ? lastUpdated.toLocaleTimeString() : "Waiting"}
          detail="Updated on the same poll cycle as the live dashboard."
        />
        <HistorySummaryCard
          label="Step goal"
          value={settings.stepGoal.toLocaleString()}
          detail="Used as the upper guide for the steps-over-time chart."
        />
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ChartCard
          title="Body temperature"
          icon={ThermometerSun}
          accentClass="flex size-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"
        >
          <ResponsiveContainer width="100%" height={220} minWidth={0}>
            <LineChart data={readings}>
              <CartesianGrid
                strokeDasharray="4 4"
                stroke="rgba(148,163,184,0.18)"
                vertical={false}
              />
              <XAxis dataKey="time" {...commonAxisProps} />
              <YAxis domain={[30, 40]} {...commonAxisProps} />
              <Tooltip {...tooltipStyle} />
              <Line
                type="monotone"
                dataKey="bodyTemp"
                stroke="#0f766e"
                strokeWidth={2.5}
                dot={false}
                name="Body °C"
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Environment temperature"
          icon={Thermometer}
          accentClass="flex size-10 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700"
        >
          <ResponsiveContainer width="100%" height={220} minWidth={0}>
            <LineChart data={readings}>
              <CartesianGrid
                strokeDasharray="4 4"
                stroke="rgba(148,163,184,0.18)"
                vertical={false}
              />
              <XAxis dataKey="time" {...commonAxisProps} />
              <YAxis domain={[15, 45]} {...commonAxisProps} />
              <Tooltip {...tooltipStyle} />
              <Line
                type="monotone"
                dataKey="envTemp"
                stroke="#0891b2"
                strokeWidth={2.5}
                dot={false}
                name="Environment °C"
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Obstacle distance"
          icon={Ruler}
          accentClass="flex size-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-700"
        >
          <ResponsiveContainer width="100%" height={220} minWidth={0}>
            <LineChart data={readings}>
              <CartesianGrid
                strokeDasharray="4 4"
                stroke="rgba(148,163,184,0.18)"
                vertical={false}
              />
              <XAxis dataKey="time" {...commonAxisProps} />
              <YAxis domain={[0, 200]} {...commonAxisProps} />
              <Tooltip {...tooltipStyle} />
              <Line
                type="monotone"
                dataKey="distance"
                stroke="#d97706"
                strokeWidth={2.5}
                dot={false}
                name="Distance cm"
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Heart signal"
          icon={Heart}
          accentClass="flex size-10 items-center justify-center rounded-2xl bg-rose-50 text-rose-700"
        >
          <ResponsiveContainer width="100%" height={220} minWidth={0}>
            <LineChart data={readings}>
              <CartesianGrid
                strokeDasharray="4 4"
                stroke="rgba(148,163,184,0.18)"
                vertical={false}
              />
              <XAxis dataKey="time" {...commonAxisProps} />
              <YAxis domain={[0, 4095]} {...commonAxisProps} />
              <Tooltip {...tooltipStyle} />
              <Line
                type="monotone"
                dataKey="heart"
                stroke="#e11d48"
                strokeWidth={2.5}
                dot={false}
                name="Heart ADC"
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Steps over time"
          icon={PersonStanding}
          accentClass="flex size-10 items-center justify-center rounded-2xl bg-violet-50 text-violet-700"
        >
          <ResponsiveContainer width="100%" height={220} minWidth={0}>
            <LineChart data={readings}>
              <CartesianGrid
                strokeDasharray="4 4"
                stroke="rgba(148,163,184,0.18)"
                vertical={false}
              />
              <XAxis dataKey="time" {...commonAxisProps} />
              <YAxis domain={[0, settings.stepGoal]} {...commonAxisProps} />
              <Tooltip {...tooltipStyle} />
              <Line
                type="monotone"
                dataKey="steps"
                stroke="#7c3aed"
                strokeWidth={2.5}
                dot={false}
                name="Steps"
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>
    </div>
  );
}
