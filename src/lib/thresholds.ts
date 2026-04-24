import type {
  ShoeData,
  AlertType,
  AlertSeverity,
  AppSettings,
} from "@/types/shoe";

/**
 * Default threshold constants used when user hasn't configured custom values.
 */
export const DEFAULT_THRESHOLDS = {
  /** Body temp considered "warm" (amber) */
  TEMP_WARM: 36.5,
  /** Body temp considered "high" (red) — default alert trigger */
  TEMP_HIGH: 37.5,
  /** Room/environment temp considered hot */
  ROOM_TEMP_WARN: 35,
  /** Obstacle distance warning zone in cm */
  OBSTACLE_WARNING: 50,
  /** Obstacle distance danger zone in cm */
  OBSTACLE_DANGER: 30,
  /** Heart rate considered a spike (BPM) */
  HEART_SPIKE: 120,
  /** Humidity threshold for discomfort warning */
  HUMIDITY_HIGH: 85,
} as const;

/**
 * Describes a detected alert condition from sensor data.
 */
export interface DetectedAlert {
  type: AlertType;
  value: string;
  severity: AlertSeverity;
}

/**
 * Evaluates current ShoeData against thresholds and returns all active alert conditions.
 *
 * @param data - Current sensor data from the ESP32
 * @param settings - User-configured settings (overrides default thresholds)
 * @returns Array of detected alerts (can be empty if all readings are normal)
 */
export function checkAlerts(
  data: ShoeData,
  settings: AppSettings,
): DetectedAlert[] {
  const alerts: DetectedAlert[] = [];

  // Fall detection — always danger (highest priority)
  if (data.fall) {
    alerts.push({
      type: "fall",
      value: "Fall detected!",
      severity: "danger",
    });
  }

  // Obstacle distance checks
  if (data.dist < 30) {
    alerts.push({
      type: "obstacle",
      value: `${data.dist.toFixed(0)}cm — OBSTACLE!`,
      severity: "danger",
    });
  } else if (data.dist < settings.obstacleThreshold) {
    alerts.push({
      type: "obstacle",
      value: `${data.dist.toFixed(0)}cm — NEAR`,
      severity: "warning",
    });
  }

  // Body temperature check
  if (data.ds > settings.tempThreshold) {
    alerts.push({
      type: "body_temp",
      value: `${data.ds.toFixed(1)}°C`,
      severity: "danger",
    });
  } else if (data.ds > DEFAULT_THRESHOLDS.TEMP_WARM) {
    alerts.push({
      type: "body_temp",
      value: `${data.ds.toFixed(1)}°C`,
      severity: "warning",
    });
  }

  // Room temperature check
  if (data.dht > settings.tempThreshold) {
    alerts.push({
      type: "room_temp",
      value: `${data.dht.toFixed(1)}°C`,
      severity: "danger",
    });
  } else if (data.dht > DEFAULT_THRESHOLDS.ROOM_TEMP_WARN) {
    alerts.push({
      type: "room_temp",
      value: `${data.dht.toFixed(1)}°C`,
      severity: "warning",
    });
  }

  // Heart rate spike check
  const hasValidHeartSignal = data.heartStatus !== "no_finger";
  const hasHeartSpike =
    data.heartStatus === "spike" ||
    (hasValidHeartSignal && data.heart > settings.heartSpikeThreshold);

  if (hasHeartSpike) {
    alerts.push({
      type: "heart_spike",
      value: `${Math.round(data.heart)} BPM`,
      severity: "danger",
    });
  }

  // Humidity check
  if (data.hum > DEFAULT_THRESHOLDS.HUMIDITY_HIGH) {
    alerts.push({
      type: "humidity",
      value: `${Math.round(data.hum)}%`,
      severity: "warning",
    });
  }

  return alerts;
}

/**
 * Returns a human-readable label for an alert type.
 *
 * @param type - The AlertType enum value
 * @returns Friendly label string
 */
export function alertTypeLabel(type: AlertType): string {
  const labels: Record<string, string> = {
    body_temp: "High Temperature",
    room_temp: "High Room Temperature",
    obstacle: "Obstacle Detected",
    fall: "Fall Detected",
    heart_spike: "Heart Rate Spike",
    humidity: "High Humidity",
    // Legacy type name mappings for backward compatibility
    high_temp: "High Temperature",
    obstacle_warning: "Obstacle Warning",
    obstacle_danger: "Obstacle Danger",
    fall_detected: "Fall Detected",
  };
  return labels[type] || type;
}
