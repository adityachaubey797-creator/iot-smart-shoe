"use client";

import dynamic from "next/dynamic";
import {
  Crosshair,
  Globe,
  Loader2,
  MapPin,
  Navigation,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { useLocation } from "@/hooks/useLocation";
import { useShoeData } from "@/hooks/useShoeData";

const LocationMap = dynamic(
  () =>
    import("@/components/LocationMap").then((module) => ({
      default: module.LocationMap,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center rounded-[2rem] bg-secondary/70">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    ),
  },
);

function InfoCard({
  title,
  value,
  description,
  icon,
}: {
  title: string;
  value: string;
  description: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="panel-surface p-5">
      <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        {icon}
        {title}
      </div>
      <p className="mt-4 font-mono text-2xl font-semibold text-foreground">
        {value}
      </p>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

export default function LocationPage() {
  const { data } = useShoeData();
  const { position, loading, error, trail, clearTrail } = useLocation(
    data?.lat,
    data?.lng,
  );

  const accuracyLabel = position
    ? position.accuracy < 10
      ? "High precision"
      : position.accuracy < 50
        ? "Good precision"
        : "Approximate"
    : "Waiting for signal";

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <PageHeader
        eyebrow="Live location"
        title="Location tracking"
        description="Review the shoe’s current position, trail history, and source quality from either browser geolocation or an attached GPS module."
        icon={<MapPin className="size-5" />}
        action={
          trail.length > 0 ? (
            <Button
              variant="outline"
              onClick={clearTrail}
              className="gap-2 rounded-full px-4"
            >
              <Trash2 className="size-4" />
              Clear trail
            </Button>
          ) : null
        }
      />

      <section className="grid gap-4 md:grid-cols-3">
        <InfoCard
          title="Coordinates"
          value={
            position ? `${position.lat.toFixed(4)}, ${position.lng.toFixed(4)}` : "Waiting"
          }
          description="Current position used for route preview and alert context."
          icon={<Navigation className="size-4 text-primary" />}
        />
        <InfoCard
          title="Accuracy"
          value={position ? `±${position.accuracy.toFixed(0)} m` : "—"}
          description={accuracyLabel}
          icon={<Crosshair className="size-4 text-primary" />}
        />
        <InfoCard
          title="Source"
          value={data?.lat ? "ESP32 GPS" : "Browser"}
          description={`${trail.length} trail point${trail.length === 1 ? "" : "s"} recorded`}
          icon={<Globe className="size-4 text-primary" />}
        />
      </section>

      <section className="panel-surface overflow-hidden p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-foreground">Map view</h2>
            <p className="text-sm text-muted-foreground">
              {data?.lat
                ? "Using live coordinates from the connected GPS module."
                : "Using browser geolocation when available."}
            </p>
          </div>
          {position ? (
            <div className="rounded-full border border-border/70 bg-white/70 px-3 py-1.5 text-xs font-semibold text-muted-foreground">
              Last update {position.timestamp.toLocaleTimeString()}
            </div>
          ) : null}
        </div>

        <div className="relative h-[480px] overflow-hidden rounded-[2rem] border border-border/60 bg-white/70">
          {error && !position ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-4 px-6 text-center">
              <div className="flex size-16 items-center justify-center rounded-3xl bg-secondary text-muted-foreground">
                <Globe className="size-7" />
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">{error}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Allow location access or connect a GPS module to the ESP32.
                </p>
              </div>
            </div>
          ) : (
            <LocationMap
              position={position}
              trail={trail}
              className="h-full w-full"
            />
          )}

          {loading && !position && !error ? (
            <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-white/70 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="size-8 animate-spin text-primary" />
                <p className="text-sm font-medium text-foreground">
                  Acquiring location...
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
