"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ShoeData, AppSettings } from "@/types/shoe";

const STEPS_KEY = "shoe_steps_today";
const DATE_KEY = "shoe_steps_date";
const ACCEL_THRESHOLD = 1.2; // g threshold for step detection
const MIN_STEP_INTERVAL = 250; // ms debounce between steps
const ROLLING_WINDOW = 5;

function readInitialSteps(): number {
  if (typeof window === "undefined") {
    return 0;
  }

  try {
    const storedDate = localStorage.getItem(DATE_KEY);
    const today = new Date().toDateString();

    if (storedDate === today) {
      const storedSteps = localStorage.getItem(STEPS_KEY);
      return storedSteps ? parseInt(storedSteps, 10) || 0 : 0;
    }

    localStorage.setItem(DATE_KEY, today);
    localStorage.setItem(STEPS_KEY, "0");
    return 0;
  } catch {
    return 0;
  }
}

export interface UseStepsReturn {
  /** Total steps today */
  steps: number;
  /** Distance walked in km */
  distanceKm: number;
  /** Estimated calories burned */
  calories: number;
  /** Goal progress 0–100 */
  goalProgress: number;
  /** Reset step counter to zero */
  resetSteps: () => void;
  /** Process new sensor data for step detection */
  appendStep: (data: ShoeData) => void;
}

/**
 * Custom hook for step detection and tracking from accelerometer data.
 *
 * Step detection algorithm:
 * 1. Compute total acceleration magnitude: sqrt(ax² + ay² + az²)
 * 2. Maintain rolling average of last 5 values
 * 3. Step detected when magnitude crosses threshold (1.2g) from below to above
 * 4. Minimum 250ms between steps (debounce)
 *
 * Persists steps to localStorage and resets daily.
 *
 * @param settings - App settings with strideLength, weightKg, stepGoal
 * @returns Step tracking state and controls
 */
export function useSteps(settings: AppSettings): UseStepsReturn {
  const [steps, setSteps] = useState(readInitialSteps);
  const rollingRef = useRef<number[]>([]);
  const wasBelowRef = useRef(true);
  const lastStepTimeRef = useRef(0);

  // Persist steps to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(STEPS_KEY, steps.toString());
      localStorage.setItem(DATE_KEY, new Date().toDateString());
    } catch {
      // Ignore
    }
  }, [steps]);

  const appendStep = useCallback((data: ShoeData) => {
    const ax = data.accelX ?? 0;
    const ay = data.accelY ?? 0;
    const az = data.accelZ ?? 0;

    // Compute acceleration magnitude in g
    const magnitude = Math.sqrt(ax * ax + ay * ay + az * az);

    // Update rolling average
    const rolling = rollingRef.current;
    rolling.push(magnitude);
    if (rolling.length > ROLLING_WINDOW) {
      rolling.shift();
    }

    // Compute rolling average
    const avgMagnitude =
      rolling.reduce((sum, v) => sum + v, 0) / rolling.length;

    // Detect step: threshold crossing from below to above
    const now = Date.now();
    if (avgMagnitude > ACCEL_THRESHOLD) {
      if (wasBelowRef.current && now - lastStepTimeRef.current > MIN_STEP_INTERVAL) {
        // Step detected!
        setSteps((prev) => prev + 1);
        lastStepTimeRef.current = now;
      }
      wasBelowRef.current = false;
    } else {
      wasBelowRef.current = true;
    }
  }, []);

  const resetSteps = useCallback(() => {
    setSteps(0);
    rollingRef.current = [];
    wasBelowRef.current = true;
    lastStepTimeRef.current = 0;
    try {
      localStorage.setItem(STEPS_KEY, "0");
    } catch {
      // Ignore
    }
  }, []);

  // Computed values
  const distanceKm = (steps * settings.strideLength) / 1000;
  const calories = steps * 0.04 * (settings.weightKg / 70);
  const goalProgress = Math.min(
    100,
    Math.round((steps / settings.stepGoal) * 100),
  );

  return {
    steps,
    distanceKm,
    calories,
    goalProgress,
    resetSteps,
    appendStep,
  };
}
