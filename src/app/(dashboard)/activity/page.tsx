"use client";

import { useEffect } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Droplets,
  Flame,
  Footprints,
  MapPin,
  PersonStanding,
  RotateCcw,
  Thermometer,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/hooks/useSettings";
import { useShoeData } from "@/hooks/useShoeData";
import { useSteps } from "@/hooks/useSteps";
import { formatHumidity, formatTemp } from "@/lib/formatters";

function getLast7DaysData(todaySteps: number, goal: number) {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const seededProgress = [0.46, 0.61, 0.73, 0.58, 0.84, 0.92, 0.67];
  const today = new Date().getDay();
  const todayIndex = today === 0 ? 6 : today - 1;

  return days.map((day, index) => {
    const steps =
      index === todayIndex ? todaySteps : Math.round(goal * seededProgress[index]);

    return {
      day,
      steps,
      color:
        steps < 5000 ? "#fb7185" : steps < 8000 ? "#f59e0b" : "#14b8a6",
    };
  });
}

function getComfortStatus(ds: number, hum: number) {
  if (ds > 34 && hum > 70) {
    return {
      label: "Warm and humid",
      tone: "border-amber-200 bg-amber-50/90",
      tip: "The shoe interior is retaining heat. Consider easing pace or airing out.",
    };
  }

  if (ds > 32 && hum > 60) {
    return {
      label: "Stable but warm",
      tone: "border-cyan-200 bg-cyan-50/90",
      tip: "Conditions are still manageable, with slight warmth building over time.",
    };
  }

  return {
    label: "Comfortable",
    tone: "border-emerald-200 bg-emerald-50/90",
    tip: "Temperature and humidity readings remain in a comfortable range.",
  };
}

function SummaryCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="panel-surface p-5">
      <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        {icon}
        {label}
      </div>
      <p className="mt-4 font-mono text-3xl font-semibold text-foreground">
        {value}
      </p>
      <p className="mt-2 text-sm text-muted-foreground">{detail}</p>
    </div>
  );
}

export default function ActivityPage() {
  const { data } = useShoeData(1000);
  const { settings } = useSettings();
  const { steps, distanceKm, calories, goalProgress, resetSteps, appendStep } =
    useSteps(settings);

  useEffect(() => {
    if (data) {
      appendStep(data);
    }
  }, [appendStep, data]);

  const weekData = getLast7DaysData(steps, settings.stepGoal);
  const comfort = data
    ? getComfortStatus(data.ds, data.hum)
    : {
        label: "Waiting for data",
        tone: "border-border bg-white/70",
        tip: "Connect mock or live telemetry to populate comfort guidance.",
      };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <PageHeader
        eyebrow="Wearer performance"
        title="Activity and comfort"
        description="Use activity metrics to understand how the shoe feels over the day, not just whether the device is online."
        icon={<PersonStanding className="size-5" />}
        action={
          <Button
            variant="outline"
            onClick={resetSteps}
            className="gap-2 rounded-full px-4"
          >
            <RotateCcw className="size-4" />
            Reset steps
          </Button>
        }
      />

      <section className="grid gap-4 md:grid-cols-3">
        <SummaryCard
          label="Steps today"
          value={steps.toLocaleString()}
          detail={`${goalProgress}% of ${settings.stepGoal.toLocaleString()} goal completed`}
          icon={<Footprints className="size-4 text-primary" />}
        />
        <SummaryCard
          label="Distance"
          value={`${distanceKm.toFixed(2)} km`}
          detail={`Based on ${settings.strideLength} m average stride length`}
          icon={<MapPin className="size-4 text-primary" />}
        />
        <SummaryCard
          label="Calories"
          value={`${Math.round(calories)} kcal`}
          detail={`Estimated using body weight ${settings.weightKg} kg`}
          icon={<Flame className="size-4 text-primary" />}
        />
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <div className="panel-surface p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Weekly steps</h2>
              <p className="text-sm text-muted-foreground">
                Today is shown live; the other bars are representative samples for the current view.
              </p>
            </div>
            <div className="rounded-full border border-border/70 bg-white/70 px-3 py-1.5 text-xs font-semibold text-muted-foreground">
              Goal {settings.stepGoal.toLocaleString()}
            </div>
          </div>
          <div className="mt-6 h-[280px] min-w-0">
            <ResponsiveContainer width="100%" height={280} minWidth={0}>
              <BarChart data={weekData} barCategoryGap="22%">
                <CartesianGrid
                  strokeDasharray="4 4"
                  stroke="rgba(148,163,184,0.18)"
                  vertical={false}
                />
                <XAxis
                  dataKey="day"
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  domain={[0, Math.max(settings.stepGoal + 2000, 15000)]}
                  tick={{ fill: "#64748b", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(255,255,255,0.96)",
                    border: "1px solid rgba(203,213,225,0.9)",
                    borderRadius: "18px",
                    fontSize: "12px",
                    padding: "8px 12px",
                    boxShadow: "0 18px 40px rgba(15,23,42,0.10)",
                  }}
                  labelStyle={{ color: "#64748b" }}
                  itemStyle={{ color: "#0f172a", fontWeight: 600 }}
                />
                <ReferenceLine
                  y={settings.stepGoal}
                  stroke="#0f766e"
                  strokeDasharray="6 4"
                  strokeWidth={1.5}
                />
                <Bar dataKey="steps" radius={[10, 10, 0, 0]} name="Steps">
                  {weekData.map((entry) => (
                    <Cell key={entry.day} fill={entry.color} fillOpacity={0.9} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={["panel-surface p-6", comfort.tone].join(" ")}>
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Thermometer className="size-4 text-primary" />
            Heat comfort index
          </div>
          <h2 className="mt-5 text-2xl font-semibold text-foreground">
            {comfort.label}
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {comfort.tip}
          </p>
          {data ? (
            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
              <div className="rounded-3xl border border-border/70 bg-white/75 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  <Thermometer className="size-3.5 text-primary" />
                  Body temperature
                </div>
                <p className="mt-3 font-mono text-2xl font-semibold text-foreground">
                  {formatTemp(data.ds)}
                </p>
              </div>
              <div className="rounded-3xl border border-border/70 bg-white/75 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  <Droplets className="size-3.5 text-primary" />
                  Humidity
                </div>
                <p className="mt-3 font-mono text-2xl font-semibold text-foreground">
                  {formatHumidity(data.hum)}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
