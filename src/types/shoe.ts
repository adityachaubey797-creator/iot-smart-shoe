/**
 * Raw JSON response shape from the ESP32 WebServer endpoint
 * GET http://<ESP32_IP>/data
 */
export interface ShoeData {
  /** DS18B20 body/foot temperature in °C */
  ds: number;
  /** DHT11 environment temperature in °C */
  dht: number;
  /** DHT11 relative humidity in % */
  hum: number;
  /** Heart rate in BPM (mapped from ESP32 heartBPM field) */
  heart: number;
  /** ESP32-derived heart signal state */
  heartStatus?: "no_finger" | "stable" | "spike";
  /** HC-SR04 obstacle distance in cm */
  dist: number;
  /** MPU6050 fall detection boolean */
  fall: boolean;
  /** Vibration motor active state */
  motor: boolean;
  /** ESP32 motor trigger reason */
  motorReason?: "fall" | "obstacle" | "near" | "temp" | "heart" | "none" | string;
  /** ESP32 uptime in seconds */
  uptime: number;
  /** Optional GPS latitude (if GPS module is connected) */
  lat?: number;
  /** Optional GPS longitude (if GPS module is connected) */
  lng?: number;
  /** Raw ESP32 accelerometer X-axis alias in g */
  ax?: number;
  /** Raw ESP32 accelerometer Y-axis alias in g */
  ay?: number;
  /** Raw ESP32 accelerometer Z-axis alias in g */
  az?: number;
  /** MPU6050 accelerometer X-axis (computed for step detection) */
  accelX?: number;
  /** MPU6050 accelerometer Y-axis */
  accelY?: number;
  /** MPU6050 accelerometer Z-axis */
  accelZ?: number;
  /** Total acceleration magnitude in g */
  totalG?: number;
}

/** Severity levels for alert classification */
export type AlertSeverity = "warning" | "danger";

/** Type of alert triggered */
export type AlertType =
  | "body_temp"
  | "room_temp"
  | "obstacle"
  | "fall"
  | "heart_spike"
  | "humidity"
  // Legacy type names for backward compatibility with existing Firebase data
  | "high_temp"
  | "obstacle_warning"
  | "obstacle_danger"
  | "fall_detected";

/**
 * A single alert entry stored in the alert history log.
 */
export interface AlertEntry {
  /** Unique ID for keying */
  id: string;
  /** Type of alert that was triggered */
  type: AlertType;
  /** Human-readable description of the alert value */
  value: string;
  /** ISO timestamp when the alert was generated */
  timestamp: string;
  /** Severity classification */
  severity: AlertSeverity;
  /** Optional location when alert was triggered */
  location?: { lat: number; lng: number; address?: string };
}

/**
 * User-configurable settings persisted in localStorage.
 */
export interface AppSettings {
  /** ESP32 IP address for data fetching */
  espIp: string;
  /** Distance threshold in cm for obstacle warnings */
  obstacleThreshold: number;
  /** Body temperature threshold in °C for high-temp alerts */
  tempThreshold: number;
  /** Heart rate BPM spike threshold */
  heartSpikeThreshold: number;
  /** Whether alert sounds are enabled */
  soundEnabled: boolean;
  /** Emergency contact phone number for SMS feature */
  emergencyContact: string;
  /** Daily step goal */
  stepGoal: number;
  /** Stride length in meters */
  strideLength: number;
  /** User weight in kg */
  weightKg: number;
  /** Whether browser notifications are enabled */
  notificationsEnabled: boolean;
}

/** @deprecated Use AppSettings instead */
export type ShoeSettings = AppSettings;
