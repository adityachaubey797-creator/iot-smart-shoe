"use client";

import { useState, useCallback, useRef } from "react";
import type { ShoeData } from "@/types/shoe";
import { formatTimeLabel } from "@/lib/formatters";

export interface ReadingPoint {
  time: string;
  bodyTemp: number;
  envTemp: number;
  distance: number;
  heart: number;
  steps: number;
  timestamp?: number;
}

export const MAX_READINGS = 60;

export function useHistory() {
  const [readings, setReadings] = useState<ReadingPoint[]>([]);
  const lastUpdateRef = useRef<number>(0);
  const stepCountRef = useRef<number>(0);

  const appendReading = useCallback(
    (d: ShoeData, currentSteps?: number) => {
      const now = Date.now();
      // Throttle pushes to max 1 per second
      if (now - lastUpdateRef.current < 1000) return;
      lastUpdateRef.current = now;

      // Track step count for history
      if (currentSteps !== undefined) {
        stepCountRef.current = currentSteps;
      }

      const point: ReadingPoint = {
        time: formatTimeLabel(new Date()),
        bodyTemp: parseFloat(d.ds.toFixed(1)),
        envTemp: parseFloat(d.dht.toFixed(1)),
        distance: parseFloat(d.dist.toFixed(0)),
        heart: Math.round(d.heart),
        steps: stepCountRef.current,
        timestamp: now,
      };

      setReadings((prev) => {
        const updated = [...prev, point].slice(-MAX_READINGS);
        return updated;
      });
    },
    [],
  );

  return { readings, appendReading };
}
