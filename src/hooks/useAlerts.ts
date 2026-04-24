"use client";

import { useCallback, useRef, useState } from "react";
import type { AlertEntry, AlertSeverity, AlertType } from "@/types/shoe";
import { alertTypeLabel } from "@/lib/thresholds";

const STORAGE_KEY = "iot-shoe-alerts";
const MAX_ALERTS = 100;
const DEDUP_INTERVAL = 30000; // 30 seconds

function readStoredAlerts(): AlertEntry[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return [];
    }

    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_ALERTS) : [];
  } catch {
    return [];
  }
}

/**
 * Return type for the useAlerts hook.
 */
export interface UseAlertsReturn {
  /** Full alert history array (newest first) */
  alerts: AlertEntry[];
  /** Add a new alert to the history */
  addAlert: (
    type: AlertType,
    value: string,
    severity: AlertSeverity,
    location?: { lat: number; lng: number; address?: string },
  ) => void;
  /** Clear all alerts from history and localStorage */
  clearAlerts: () => void;
  /** Get alerts filtered by severity */
  filterBySeverity: (severity: AlertSeverity | "all") => AlertEntry[];
}

/**
 * Play a short beep using Web Audio API.
 * No audio file needed — pure synthesis.
 */
function playSoundAlert() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 440;
    gain.gain.value = 0.3;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc.stop(ctx.currentTime + 0.35);
    setTimeout(() => ctx.close(), 500);
  } catch {
    // Ignore audio errors
  }
}

/**
 * Custom hook for managing alert history with localStorage persistence.
 *
 * Stores up to 100 alert entries, newest first.
 * Each entry includes type, value, timestamp, severity, and optional location.
 * Persists to localStorage under the "iot-shoe-alerts" key.
 *
 * Features:
 * - Deduplication: same type not re-added within 30 seconds
 * - Browser push notifications for danger alerts
 * - Audio beep for danger alerts (if soundEnabled)
 *
 * @returns Object with alerts array, addAlert function, clearAlerts, and filterBySeverity
 */
export function useAlerts(): UseAlertsReturn {
  const [alerts, setAlerts] = useState<AlertEntry[]>(readStoredAlerts);
  const lastAlertTimesRef = useRef<Map<string, number>>(new Map());

  const addAlert = useCallback(
    (
      type: AlertType,
      value: string,
      severity: AlertSeverity,
      location?: { lat: number; lng: number; address?: string },
    ) => {
      // Deduplication: same type not re-added within 30 seconds
      const now = Date.now();
      const lastTime = lastAlertTimesRef.current.get(type) || 0;
      if (now - lastTime < DEDUP_INTERVAL) {
        return;
      }
      lastAlertTimesRef.current.set(type, now);

      const entry: AlertEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        type,
        value,
        timestamp: new Date().toISOString(),
        severity,
        location,
      };

      setAlerts((prev) => {
        const updated = [entry, ...prev].slice(0, MAX_ALERTS);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // Ignore storage errors
        }
        return updated;
      });

      // Browser push notification for danger alerts
      if (severity === "danger") {
        try {
          if (
            typeof Notification !== "undefined" &&
            Notification.permission === "granted"
          ) {
            new Notification("Smart Shoe Alert", {
              body: `${alertTypeLabel(type)}: ${value}`,
              icon: "/favicon.ico",
            });
          }
        } catch {
          // Ignore notification errors
        }

        // Play sound alert if enabled
        try {
          const settingsStr = localStorage.getItem("iot-shoe-settings");
          if (settingsStr) {
            const settings = JSON.parse(settingsStr);
            if (settings.soundEnabled !== false) {
              playSoundAlert();
            }
          } else {
            playSoundAlert(); // default is sound enabled
          }
        } catch {
          // Ignore
        }
      }
    },
    [],
  );

  const clearAlerts = useCallback(() => {
    setAlerts([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const filterBySeverity = useCallback(
    (severity: AlertSeverity | "all") => {
      if (severity === "all") return alerts;
      return alerts.filter((a) => a.severity === severity);
    },
    [alerts],
  );

  return { alerts, addAlert, clearAlerts, filterBySeverity };
}
