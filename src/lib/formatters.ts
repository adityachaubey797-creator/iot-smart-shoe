/**
 * Formats seconds into HH:MM:SS string representation.
 *
 * @param totalSeconds - Total uptime in seconds from ESP32
 * @returns Formatted time string like "01:23:45"
 *
 * @example
 * formatUptime(3661) // "01:01:01"
 * formatUptime(0)    // "00:00:00"
 */
export function formatUptime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((v) => String(Math.floor(v)).padStart(2, "0"))
    .join(":");
}

/**
 * Formats a temperature value with unit suffix.
 *
 * @param temp - Temperature in Celsius
 * @param precision - Decimal places (default: 1)
 * @returns Formatted string like "36.5°C"
 */
export function formatTemp(temp: number, precision = 1): string {
  return `${temp.toFixed(precision)}°C`;
}

/**
 * Formats distance value with unit suffix.
 *
 * @param cm - Distance in centimeters
 * @returns Formatted string like "124 cm" or "1.24 m" for values >= 100
 */
export function formatDistance(cm: number): string {
  if (cm >= 1000) {
    return `${(cm / 100).toFixed(1)} m`;
  }
  return `${cm.toFixed(0)} cm`;
}

/**
 * Formats humidity percentage.
 *
 * @param hum - Humidity value (0–100)
 * @returns Formatted string like "65%"
 */
export function formatHumidity(hum: number): string {
  return `${Math.round(hum)}%`;
}

/**
 * Returns a "HH:MM:SS" label from a Date object for chart axes.
 *
 * @param date - Date to format
 * @returns Time string like "14:05:23"
 */
export function formatTimeLabel(date: Date): string {
  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

/**
 * Returns a human-readable relative time string.
 *
 * @param ts - Timestamp in milliseconds or ISO string
 * @returns Relative time like "2 min ago", "just now", etc.
 */
export function formatTimeAgo(ts: number | string): string {
  const now = Date.now();
  const then = typeof ts === "string" ? new Date(ts).getTime() : ts;
  const diffMs = now - then;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffSec < 10) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffMin < 60) return `${diffMin} min ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${diffDay}d ago`;
}
