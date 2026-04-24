"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { ShoeData } from "@/types/shoe";
import { getShoeData } from "@/lib/dataSource";

/**
 * Return type for the useShoeData hook.
 */
export interface UseShoeDataReturn {
  /** Latest sensor data from ESP32 or Mock (null if not yet received) */
  data: ShoeData | null;
  /** Whether the initial fetch is still loading */
  loading: boolean;
  /** Error message if the last fetch failed */
  error: string | null;
  /** Timestamp of the last successful fetch */
  lastUpdated: Date | null;
  /** Whether we're actively connected (received data within last 3 seconds) */
  connected: boolean;
}

/**
 * Custom hook that polls the data source (Live or Mock) for sensor data.
 *
 * Fetches via getShoeData() every `intervalMs` milliseconds.
 * Includes automatic cleanup of the interval timer on unmount.
 *
 * @param intervalMs - Polling interval in milliseconds (default: 1000)
 * @returns Object containing current data, loading state, error info, and connection status
 */
export function useShoeData(intervalMs = 1000): UseShoeDataReturn {
  const [data, setData] = useState<ShoeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [connected, setConnected] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastSuccessRef = useRef<number>(0);

  const fetchData = useEffectEvent(async () => {
    try {
      const freshData = await getShoeData();
      setData(freshData);
      setError(null);
      setLastUpdated(new Date());
      lastSuccessRef.current = Date.now();
      setConnected(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Fetch failed";
      setError(msg);
      // Fallback: If live fetch fails, we retain the last known `data` but flag as disconnected.
      if (Date.now() - lastSuccessRef.current > 3000) {
        setConnected(false);
      }
    } finally {
      setLoading(false);
    }
  });

  useEffect(() => {
    const initialFetchId = window.setTimeout(() => {
      void fetchData();
    }, 0);

    intervalRef.current = setInterval(() => {
      void fetchData();
    }, intervalMs);

    return () => {
      window.clearTimeout(initialFetchId);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [intervalMs]);

  return { data, loading, error, lastUpdated, connected };
}
