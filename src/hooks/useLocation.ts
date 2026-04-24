"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";

const TRAIL_STORAGE_KEY = "shoe_trail";
const MAX_TRAIL = 300;

function readStoredTrail(): TrailPoint[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const stored = localStorage.getItem(TRAIL_STORAGE_KEY);
    if (!stored) {
      return [];
    }

    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.map((point: { lat: number; lng: number; timestamp: string }) => ({
      lat: point.lat,
      lng: point.lng,
      timestamp: new Date(point.timestamp),
    }));
  } catch {
    return [];
  }
}

/**
 * GPS coordinate pair with optional address.
 */
export interface GeoPosition {
  /** Latitude in degrees */
  lat: number;
  /** Longitude in degrees */
  lng: number;
  /** Accuracy in meters */
  accuracy: number;
  /** Timestamp of the reading */
  timestamp: Date;
  /** Reverse-geocoded address string */
  address?: string;
}

/**
 * A recorded location trail entry.
 */
export interface TrailPoint {
  lat: number;
  lng: number;
  timestamp: Date;
}

/**
 * Return type for the useLocation hook.
 */
export interface UseLocationReturn {
  /** Current GPS position (null if not yet acquired) */
  position: GeoPosition | null;
  /** Whether geolocation is currently loading */
  loading: boolean;
  /** Error message if geolocation failed */
  error: string | null;
  /** Trail of past positions for drawing a path on the map */
  trail: TrailPoint[];
  /** Clear the trail history */
  clearTrail: () => void;
}

/**
 * Reverse geocode coordinates using the free Nominatim service.
 */
async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<string | undefined> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
      { headers: { "User-Agent": "SmartIoTShoe/1.0" } },
    );
    if (!res.ok) return undefined;
    const data = await res.json();
    return data.display_name || undefined;
  } catch {
    return undefined;
  }
}

/**
 * Custom hook for tracking device location using the browser Geolocation API.
 *
 * Uses `watchPosition` with high accuracy for continuous updates.
 * Falls back gracefully if geolocation is unavailable.
 * Also accepts optional lat/lng from ESP32 sensor data (if a GPS module is connected).
 *
 * Features:
 * - High accuracy GPS tracking
 * - Reverse geocoding via Nominatim (free, no key)
 * - Trail persistence in localStorage (max 300 points)
 *
 * @param espLat - Optional latitude from ESP32 GPS module
 * @param espLng - Optional longitude from ESP32 GPS module
 * @returns Object with current position, loading state, error, and trail history
 */
export function useLocation(
  espLat?: number,
  espLng?: number,
): UseLocationReturn {
  const [position, setPosition] = useState<GeoPosition | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trail, setTrail] = useState<TrailPoint[]>(readStoredTrail);
  const watchIdRef = useRef<number | null>(null);
  const lastGeocodeRef = useRef<number>(0);

  // Persist trail to localStorage when it changes
  useEffect(() => {
    if (trail.length === 0) return;
    try {
      localStorage.setItem(TRAIL_STORAGE_KEY, JSON.stringify(trail));
    } catch {
      // Ignore storage errors
    }
  }, [trail]);

  const commitPosition = useEffectEvent(
    async (lat: number, lng: number, accuracy: number) => {
      const now = new Date();
      const newPos: GeoPosition = {
        lat,
        lng,
        accuracy,
        timestamp: now,
      };

      // Throttle reverse geocoding to every 30 seconds
      if (Date.now() - lastGeocodeRef.current > 30000) {
        lastGeocodeRef.current = Date.now();
        const address = await reverseGeocode(lat, lng);
        if (address) newPos.address = address;
      }

      setPosition((prev) => ({
        ...newPos,
        address: newPos.address || prev?.address,
      }));
      setLoading(false);
      setError(null);
      setTrail((prev) =>
        [...prev, { lat, lng, timestamp: now }].slice(-MAX_TRAIL),
      );
    },
  );

  const reportUnsupported = useEffectEvent(() => {
    setError("Geolocation is not supported by this browser");
    setLoading(false);
  });

  const reportGeoError = useEffectEvent((message: string) => {
    setError(message);
    setLoading(false);
  });

  // If ESP32 provides GPS data, use that as the primary source
  useEffect(() => {
    if (
      espLat !== undefined &&
      espLng !== undefined &&
      espLat !== 0 &&
      espLng !== 0
    ) {
      const syncId = window.setTimeout(() => {
        void commitPosition(espLat, espLng, 5);
      }, 0);
      return () => window.clearTimeout(syncId);
    }
  }, [espLat, espLng]);

  // Browser Geolocation API fallback
  useEffect(() => {
    // Skip browser geolocation if ESP32 GPS is providing data
    if (
      espLat !== undefined &&
      espLng !== undefined &&
      espLat !== 0 &&
      espLng !== 0
    ) {
      return;
    }

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      const unsupportedId = window.setTimeout(() => {
        reportUnsupported();
      }, 0);
      return () => window.clearTimeout(unsupportedId);
    }

    const onSuccess = (pos: GeolocationPosition) => {
      void commitPosition(
        pos.coords.latitude,
        pos.coords.longitude,
        pos.coords.accuracy,
      );
    };

    const onError = (err: GeolocationPositionError) => {
      reportGeoError(err.message);
    };

    // Start watching position with high accuracy
    watchIdRef.current = navigator.geolocation.watchPosition(
      onSuccess,
      onError,
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [espLat, espLng]);

  const clearTrail = useCallback(() => {
    setTrail([]);
    try {
      localStorage.removeItem(TRAIL_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  return { position, loading, error, trail, clearTrail };
}
