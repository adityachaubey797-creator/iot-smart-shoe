"use client";

import { useCallback, useState, useEffect } from "react";
import type { AppSettings } from "@/types/shoe";
import { DEFAULT_SETTINGS } from "@/lib/defaults";

const STORAGE_KEY = "iot-shoe-settings";

function readStoredSettings(): AppSettings {
  if (typeof window === "undefined") {
    return DEFAULT_SETTINGS;
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return DEFAULT_SETTINGS;
    }

    return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/**
 * Return type for the useSettings hook.
 */
export interface UseSettingsReturn {
  /** Current settings object */
  settings: AppSettings;
  /** Update one or more setting fields */
  updateSettings: (partial: Partial<AppSettings>) => void;
  /** Reset settings to defaults */
  resetSettings: () => void;
}

/**
 * Custom hook for managing user settings with localStorage persistence.
 *
 * Reads from and writes to localStorage under "iot-shoe-settings".
 * Provides partial update semantics and reset-to-defaults functionality.
 *
 * @returns Object with current settings, updateSettings, and resetSettings
 *
 * @example
 * ```tsx
 * const { settings, updateSettings } = useSettings();
 * updateSettings({ espIp: "192.168.1.100" });
 * ```
 */
export function useSettings(): UseSettingsReturn {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    setSettings(readStoredSettings());
  }, []);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...partial };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SETTINGS));
    } catch {
      // Ignore storage errors
    }
  }, []);

  return { settings, updateSettings, resetSettings };
}
