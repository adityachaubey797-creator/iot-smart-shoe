"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bell,
  Cpu,
  Droplets,
  Footprints,
  Gauge,
  HeartPulse,
  MapPin,
  Radar,
  ShieldAlert,
  Thermometer,
  Timer,
  Vibrate,
  Wind,
} from "lucide-react";
import { AlertBanner } from "@/components/AlertBanner";
import { PageHeader } from "@/components/PageHeader";
import { SensorCard } from "@/components/SensorCard";
import { StatusBadge } from "@/components/StatusBadge";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAlerts } from "@/hooks/useAlerts";
import { useLocation } from "@/hooks/useLocation";
import { useSettings } from "@/hooks/useSettings";
import { useShoeData } from "@/hooks/useShoeData";
import { useSteps } from "@/hooks/useSteps";
import {
  formatDistance,
  formatHumidity,
  formatTemp,
  formatUptime,
} from "@/lib/formatters";
import { DEFAULT_EMERGENCY_CONTACT } from "@/lib/defaults";
import { alertTypeLabel, checkAlerts } from "@/lib/thresholds";
import { cn } from "@/lib/utils";
import type { ShoeData } from "@/types/shoe";

function getComfortStatus(bodyTemp?: number, humidity?: number) {
  if (bodyTemp === undefined || humidity === undefined) {
    return {
      label: "Waiting for data",
      summary: "Mock or live sensor data will update this comfort estimate automatically.",
      tone: "border-border bg-white/70 text-foreground",
      badge: "Monitoring",
    };
  }

  if (bodyTemp > 34 || humidity > 75) {
    return {
      label: "Warm and humid",
      summary:
        "Conditions inside the shoe are elevated. Consider a short break or lighter footwear.",
      tone: "border-amber-200 bg-amber-50/90 text-amber-900",
      badge: "Attention",
    };
  }

  if (bodyTemp > 32.5 || humidity > 65) {
    return {
      label: "Slightly warm",
      summary:
        "Comfort is still acceptable, but readings suggest the shoe is retaining some heat.",
      tone: "border-cyan-200 bg-cyan-50/90 text-cyan-950",
      badge: "Steady",
    };
  }

  return {
    label: "Comfortable",
    summary:
      "Temperature and humidity are in a stable range for regular daily wear.",
    tone: "border-emerald-200 bg-emerald-50/90 text-emerald-950",
    badge: "Optimal",
  };
}

function formatG(value?: number) {
  return value === undefined ? "—" : `${value.toFixed(2)} g`;
}

function formatMotorReason(reason?: string) {
  const reasonMap: Record<string, string> = {
    fall: "Fall detected",
    obstacle: "Obstacle under 30cm",
    near: "Obstacle 30-80cm",
    temp: "High body temp",
    heart: "Heart spike",
    none: "No trigger",
  };

  return reasonMap[reason || "none"] || reason || "No trigger";
}

function getHeartStatusLabel(data?: ShoeData | null) {
  if (!data) return "Waiting";
  if (data.heartStatus === "no_finger") return "No finger";
  if (data.heartStatus === "spike") return "Spike";
  return "Stable";
}

function buildSmsReadings(data: ShoeData) {
  return {
    bodyTemp: data.ds,
    roomTemp: data.dht,
    humidity: data.hum,
    heart: data.heart,
    heartStatus: data.heartStatus,
    distance: data.dist,
    fall: data.fall,
    motor: data.motor,
    motorReason: data.motorReason,
    ax: data.accelX ?? data.ax,
    ay: data.accelY ?? data.ay,
    az: data.accelZ ?? data.az,
    totalG: data.totalG,
    uptime: data.uptime,
  };
}

function TelemetryCell({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="panel-subtle min-w-0 p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 break-words font-mono text-lg font-semibold text-foreground">
        {value}
      </p>
      {detail ? (
        <p className="mt-1 break-words text-xs text-muted-foreground">{detail}</p>
      ) : null}
    </div>
  );
}

export default function DashboardPage() {
  const { data, loading, connected, lastUpdated } = useShoeData(1000);
  const { addAlert } = useAlerts();
  const { settings } = useSettings();
  const { steps, distanceKm, calories, goalProgress, appendStep } =
    useSteps(settings);
  const { position } = useLocation(data?.lat, data?.lng);
  const lastAlertRef = useRef<string>("");

  useEffect(() => {
    if (data) {
      appendStep(data);
    }
  }, [appendStep, data]);

  const processAlerts = useCallback(() => {
    if (!data) return;

    const detected = checkAlerts(data, settings);
    const alertKey = detected.map((alert) => alert.type).join(",");
    const smsRecipient =
      settings.emergencyContact.trim() || DEFAULT_EMERGENCY_CONTACT;

    if (alertKey && alertKey !== lastAlertRef.current) {
      detected.forEach((alert) => {
        const alertLocation = position
          ? { lat: position.lat, lng: position.lng, address: position.address }
          : undefined;

        addAlert(alert.type, alert.value, alert.severity, alertLocation);

        if (alert.severity === "danger") {
          fetch("/api/sms", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              message: alert.value,
              alertType: alertTypeLabel(alert.type),
              severity: alert.severity,
              to: smsRecipient,
              location: position
                ? { lat: position.lat, lng: position.lng, address: position.address }
                : undefined,
              readings: buildSmsReadings(data),
            }),
          }).catch((error) => console.error("SMS trigger failed", error));
        }
      });
    }

    lastAlertRef.current = alertKey;
  }, [addAlert, data, position, settings]);

  useEffect(() => {
    processAlerts();
  }, [processAlerts]);

  const activeAlerts = data ? checkAlerts(data, settings) : [];
  const dangerAlerts = activeAlerts.filter((alert) => alert.severity === "danger");
  const warningAlerts = activeAlerts.filter(
    (alert) => alert.severity === "warning",
  );
  const isHeartSpike = data
    ? data.heartStatus === "spike" ||
      (data.heartStatus !== "no_finger" &&
        data.heart > settings.heartSpikeThreshold)
    : false;
  const hasFinger = data ? data.heartStatus !== "no_finger" : false;

  const bodyTempColor =
    !data ? "default" : data.ds > settings.tempThreshold ? "red" : data.ds > 36.5 ? "amber" : "green";
  const roomTempColor =
    !data ? "default" : data.dht > settings.tempThreshold ? "red" : data.dht > 35 ? "amber" : "green";
  const obstacleColor =
    !data
      ? "default"
      : data.dist < 30
        ? "red"
        : data.dist < settings.obstacleThreshold
          ? "amber"
          : "green";
  const heartColor =
    !data
      ? "default"
      : isHeartSpike
        ? "red"
        : hasFinger
          ? "green"
          : "blue";

  const bodyTempStatus = !data
    ? { variant: "ok" as const, label: "WAITING" }
    : data.ds > settings.tempThreshold
      ? { variant: "danger" as const, label: "HIGH" }
      : data.ds > 36.5
        ? { variant: "warn" as const, label: "WARM" }
        : { variant: "ok" as const, label: "NORMAL" };

  const heartStatus = !data
    ? { variant: "ok" as const, label: "WAITING" }
    : !hasFinger
      ? { variant: "warn" as const, label: "NO FINGER" }
      : isHeartSpike
      ? { variant: "danger" as const, label: "SPIKE" }
      : { variant: "ok" as const, label: "STABLE" };

  const comfort = getComfortStatus(data?.ds, data?.hum);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-36 rounded-[2rem] bg-slate-100/80" />
        <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
          <Skeleton className="h-64 rounded-[2rem] bg-slate-100/80" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            <Skeleton className="h-30 rounded-[2rem] bg-slate-100/80" />
            <Skeleton className="h-30 rounded-[2rem] bg-slate-100/80" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-44 rounded-[2rem] bg-slate-100/80" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {dangerAlerts.length > 0 ? (
        <AlertBanner
          messages={dangerAlerts.map(
            (alert) => `${alertTypeLabel(alert.type)}: ${alert.value}`,
          )}
          severity="danger"
        />
      ) : null}
      {warningAlerts.length > 0 && dangerAlerts.length === 0 ? (
        <AlertBanner
          messages={warningAlerts.map(
            (alert) => `${alertTypeLabel(alert.type)}: ${alert.value}`,
          )}
          severity="warning"
        />
      ) : null}

      <PageHeader
        eyebrow="Wearer overview"
        title="Daily comfort and activity"
        description="Track today’s steps, shoe comfort, and live safety telemetry without leaving the home dashboard."
        icon={<Footprints className="size-5" />}
        action={
          <>
            <div className="hidden rounded-full border border-border/70 bg-white/70 px-4 py-2 text-sm font-medium text-muted-foreground sm:flex">
              {connected
                ? `Connected${settings.espIp ? ` to ${settings.espIp}` : " in demo mode"}`
                : "Offline — check connection settings"}
            </div>
            <Link
              href="/settings"
              className={cn(buttonVariants(), "gap-2 rounded-full px-4")}
            >
              Tune settings
              <ArrowRight className="size-4" />
            </Link>
          </>
        }
      />

      <motion.section 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="grid gap-4 xl:grid-cols-[1.45fr_1fr]"
      >
        <div className="panel-surface p-6 sm:p-7">
          <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                <Footprints className="size-4 text-primary" />
                Daily progress
              </div>
              <div>
                <p className="metric-value">{steps.toLocaleString()}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {goalProgress}% of {settings.stepGoal.toLocaleString()} steps completed today
                </p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3 md:min-w-[20rem]">
              <div className="rounded-3xl border border-border/70 bg-secondary/70 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                  Distance
                </p>
                <p className="mt-3 font-mono text-2xl font-semibold text-foreground">
                  {distanceKm.toFixed(2)} km
                </p>
              </div>
              <div className="rounded-3xl border border-border/70 bg-secondary/70 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                  Calories
                </p>
                <p className="mt-3 font-mono text-2xl font-semibold text-foreground">
                  {Math.round(calories)} kcal
                </p>
              </div>
              <div className="rounded-3xl border border-border/70 bg-secondary/70 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                  Alerts
                </p>
                <p className="mt-3 font-mono text-2xl font-semibold text-foreground">
                  {activeAlerts.length}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <div className="h-3 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-[linear-gradient(90deg,rgba(13,148,136,0.95),rgba(8,145,178,0.88))] transition-all duration-500"
                style={{ width: `${Math.min(goalProgress, 100)}%` }}
              />
            </div>
            <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted-foreground">
              <span className="rounded-full border border-border/70 bg-white/70 px-3 py-1.5">
                Goal {settings.stepGoal.toLocaleString()} steps
              </span>
              <span className="rounded-full border border-border/70 bg-white/70 px-3 py-1.5">
                Stride {settings.strideLength} m
              </span>
              <span className="rounded-full border border-border/70 bg-white/70 px-3 py-1.5">
                Weight {settings.weightKg} kg
              </span>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
          <div className={["panel-surface p-6", comfort.tone].join(" ")}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Wind className="size-4" />
                Comfort index
              </div>
              <StatusBadge variant="ok" label={comfort.badge} />
            </div>
            <h2 className="mt-5 text-2xl font-semibold">{comfort.label}</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {comfort.summary}
            </p>
            {data ? (
              <div className="mt-5 flex flex-wrap gap-2 text-xs text-muted-foreground">
                <span className="rounded-full border border-current/10 bg-white/70 px-3 py-1.5">
                  Body {formatTemp(data.ds)}
                </span>
                <span className="rounded-full border border-current/10 bg-white/70 px-3 py-1.5">
                  Humidity {formatHumidity(data.hum)}
                </span>
              </div>
            ) : null}
          </div>

          <div className="panel-surface p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Bell className="size-4 text-primary" />
              Readiness
            </div>
            <div className="mt-5 grid gap-3">
              <div className="rounded-3xl border border-border/70 bg-secondary/60 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                  Last update
                </p>
                <p className="mt-2 font-mono text-lg font-semibold text-foreground">
                  {lastUpdated ? lastUpdated.toLocaleTimeString() : "Waiting"}
                </p>
              </div>
              <div className="rounded-3xl border border-border/70 bg-secondary/60 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                  Alert location
                </p>
                <p className="mt-2 text-sm font-medium text-foreground">
                  {position?.address
                    ? position.address
                    : position
                      ? `${position.lat.toFixed(4)}, ${position.lng.toFixed(4)}`
                      : "Location is attached when a signal is available"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      <motion.section 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-foreground">Wellness</h2>
            <p className="text-sm text-muted-foreground">
              Readings that describe day-to-day comfort and activity.
            </p>
          </div>
          {data ? (
            <div className="hidden items-center gap-2 rounded-full border border-border/70 bg-white/70 px-3 py-1.5 text-xs font-medium text-muted-foreground md:flex">
              <Droplets className="size-3.5 text-primary" />
              Humidity {formatHumidity(data.hum)}
            </div>
          ) : null}
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <SensorCard
            label="Body Temperature"
            value={data ? formatTemp(data.ds) : "—"}
            icon={<Thermometer className="size-5" />}
            color={bodyTempColor}
          >
            <StatusBadge
              variant={bodyTempStatus.variant}
              label={bodyTempStatus.label}
            />
          </SensorCard>

          <SensorCard
            label="Environment"
            value={data ? formatTemp(data.dht) : "—"}
            icon={<Wind className="size-5" />}
            color={roomTempColor}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Droplets className="size-3 text-primary" />
                  Humidity
                </span>
                <span className="font-mono font-semibold text-foreground">
                  {data ? formatHumidity(data.hum) : "—"}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/70">
                <div
                  className="h-full rounded-full bg-[linear-gradient(90deg,rgba(13,148,136,0.95),rgba(8,145,178,0.88))] transition-all duration-500"
                  style={{ width: `${data ? Math.min(data.hum, 100) : 0}%` }}
                />
              </div>
            </div>
          </SensorCard>

          <SensorCard
            label="Heart Rate"
            value={data ? Math.round(data.heart).toString() : "—"}
            icon={<HeartPulse className="size-5" />}
            color={heartColor}
          >
            <div className="flex items-center gap-2">
              <StatusBadge
                variant={heartStatus.variant}
                label={heartStatus.label}
                className="bg-white/80"
              />
              <span className="text-[11px] font-medium text-muted-foreground">
                BPM
              </span>
            </div>
          </SensorCard>
        </div>
      </motion.section>

      <motion.section 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="space-y-4"
      >
        <div>
          <h2 className="text-xl font-semibold text-foreground">Safety</h2>
          <p className="text-sm text-muted-foreground">
            Keep obstacle and fall signals visible without overwhelming the daily view.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <SensorCard
            label="Obstacle Distance"
            value={data ? formatDistance(data.dist) : "—"}
            icon={<Radar className="size-5" />}
            color={obstacleColor}
          >
            {data && data.dist < 30 ? (
              <StatusBadge variant="danger" label="DANGER" pulse />
            ) : data && data.dist < settings.obstacleThreshold ? (
              <StatusBadge variant="warn" label="WARNING" />
            ) : (
              <StatusBadge variant="ok" label="CLEAR" />
            )}
          </SensorCard>

          <SensorCard
            label="Fall Detection"
            value={data?.fall ? "FALL" : "Safe"}
            icon={<ShieldAlert className="size-5" />}
            color={data?.fall ? "red" : "green"}
            flash={data?.fall ?? false}
          >
            <StatusBadge
              variant={data?.fall ? "danger" : "ok"}
              label={data?.fall ? "FALL DETECTED" : "NO FALL"}
              pulse={data?.fall ?? false}
            />
          </SensorCard>

          <SensorCard
            label="Vibration Motor"
            value={data?.motor ? "ACTIVE" : "STANDBY"}
            icon={<Vibrate className="size-5" />}
            color={data?.motor ? "amber" : "default"}
          >
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                variant={data?.motor ? "warn" : "ok"}
                label={data?.motor ? "RUNNING" : "IDLE"}
              />
              <span className="text-[11px] font-medium text-muted-foreground">
                {formatMotorReason(data?.motorReason)}
              </span>
            </div>
          </SensorCard>
        </div>
      </motion.section>

      <motion.section 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="space-y-4"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-semibold text-foreground">
              <Cpu className="size-5 text-primary" />
              Live ESP32 packet
            </h2>
            <p className="text-sm text-muted-foreground">
              Complete values from the device JSON response, normalized for the dashboard.
            </p>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border/70 bg-white/70 px-3 py-1.5 text-xs font-semibold text-muted-foreground">
            <Gauge className="size-3.5 text-primary" />
            Total G {formatG(data?.totalG)}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <TelemetryCell
            label="Body temp"
            value={data ? formatTemp(data.ds) : "—"}
            detail="DS18B20"
          />
          <TelemetryCell
            label="Room temp"
            value={data ? formatTemp(data.dht) : "—"}
            detail="DHT11"
          />
          <TelemetryCell
            label="Humidity"
            value={data ? formatHumidity(data.hum) : "—"}
            detail="DHT11"
          />
          <TelemetryCell
            label="Heart Rate"
            value={data ? `${Math.round(data.heart)} bpm` : "—"}
            detail={getHeartStatusLabel(data)}
          />
          <TelemetryCell
            label="Obstacle"
            value={data ? formatDistance(data.dist) : "—"}
            detail="HC-SR04"
          />
          <TelemetryCell
            label="Fall"
            value={data?.fall ? "YES" : data ? "NO" : "—"}
            detail="MPU6050"
          />
          <TelemetryCell
            label="Motor"
            value={data?.motor ? "ON" : data ? "OFF" : "—"}
            detail={formatMotorReason(data?.motorReason)}
          />
          <TelemetryCell
            label="Uptime"
            value={data ? formatUptime(data.uptime) : "—"}
            detail="ESP32 session"
          />
          <TelemetryCell
            label="Accel X"
            value={formatG(data?.accelX ?? data?.ax)}
            detail="g"
          />
          <TelemetryCell
            label="Accel Y"
            value={formatG(data?.accelY ?? data?.ay)}
            detail="g"
          />
          <TelemetryCell
            label="Accel Z"
            value={formatG(data?.accelZ ?? data?.az)}
            detail="g"
          />
          <TelemetryCell
            label="Total accel"
            value={formatG(data?.totalG)}
            detail="sqrt(x^2 + y^2 + z^2)"
          />
          <TelemetryCell
            label="Latitude"
            value={
              position
                ? position.lat.toFixed(5)
                : data?.lat !== undefined
                  ? data.lat.toFixed(5)
                  : "—"
            }
            detail="Alert location"
          />
          <TelemetryCell
            label="Longitude"
            value={
              position
                ? position.lng.toFixed(5)
                : data?.lng !== undefined
                  ? data.lng.toFixed(5)
                  : "—"
            }
            detail="Alert location"
          />
          <TelemetryCell
            label="SMS recipient"
            value={settings.emergencyContact.trim() || DEFAULT_EMERGENCY_CONTACT}
            detail="Danger alerts"
          />
          <TelemetryCell
            label="Connection"
            value={connected ? "LIVE" : "OFFLINE"}
            detail={settings.espIp || "Mock mode"}
          />
        </div>
      </motion.section>

      <motion.section 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="grid gap-4 lg:grid-cols-[1fr_1.1fr]"
      >
        <SensorCard
          label="ESP32 Uptime"
          value={data ? formatUptime(data.uptime) : "—"}
          icon={<Timer className="size-5" />}
          color="blue"
        >
          <div className="text-xs text-muted-foreground">
            Runtime since the current device session started.
          </div>
        </SensorCard>

        <div className="panel-surface p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <MapPin className="size-4 text-primary" />
            Next actions
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Link
              href="/activity"
              className="rounded-3xl border border-border/70 bg-secondary/60 p-4 transition-colors hover:bg-secondary"
            >
              <p className="text-sm font-semibold text-foreground">Review activity</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Dive into weekly progress, calories, and comfort trends.
              </p>
            </Link>
            <Link
              href="/alerts"
              className="rounded-3xl border border-border/70 bg-secondary/60 p-4 transition-colors hover:bg-secondary"
            >
              <p className="text-sm font-semibold text-foreground">Audit alerts</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Check warning history, severity levels, and captured locations.
              </p>
            </Link>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
