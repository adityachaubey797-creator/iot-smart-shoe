// ─────────────────────────────────────────────
// TO SWITCH TO REAL HARDWARE:
// 1. Go to /settings in the dashboard
// 2. Set Data Mode to LIVE
// 3. Enter your ESP32 IP address
// 4. Click Test Connection
// No code changes needed.
// ─────────────────────────────────────────────

import { ShoeData } from "../types/shoe";

// Global state for mock mode simulation
let t = 0;
const startTime = Date.now();
let lastKnownLive: ShoeData | null = null;

type RawShoeData = Partial<ShoeData> & Record<string, unknown>;

const ESP_HEART_MIN = 40;
const ESP_HEART_MAX = 220;
const ESP_HEART_SPIKE = 120;

function toNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  return undefined;
}

function toBoolean(value: unknown): boolean | undefined {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    if (value === "true") return true;
    if (value === "false") return false;
  }

  return undefined;
}

function normalizeHeartStatus(
  value: unknown,
  heart: number,
): ShoeData["heartStatus"] {
  if (value === "no_finger" || value === "stable" || value === "spike") {
    return value;
  }

  if (heart >= ESP_HEART_MIN && heart <= ESP_HEART_MAX) {
    return heart > ESP_HEART_SPIKE ? "spike" : "stable";
  }

  return "no_finger";
}

export function normalizeShoeData(raw: RawShoeData): ShoeData {
  const accelX = toNumber(raw.accelX) ?? toNumber(raw.ax) ?? 0;
  const accelY = toNumber(raw.accelY) ?? toNumber(raw.ay) ?? 0;
  const accelZ = toNumber(raw.accelZ) ?? toNumber(raw.az) ?? 0;
  const totalG =
    toNumber(raw.totalG) ??
    Math.sqrt(accelX * accelX + accelY * accelY + accelZ * accelZ);

  // Map ESP32 field names → internal field names
  // ESP32 sends: bodyTemp, roomTemp, humidity, heartBPM, heartRaw, distance, steps, fall, motor(string)
  // Dashboard expects: ds, dht, hum, heart, dist, fall, motor(bool), motorReason(string)
  const heart = toNumber(raw.heartBPM) ?? toNumber(raw.heart) ?? toNumber(raw.heartRaw) ?? 0;
  const lat = toNumber(raw.lat);
  const lng = toNumber(raw.lng);

  // Motor: ESP32 sends motor as a string reason ("none", "near", "fall", etc.)
  // Dashboard expects motor as boolean + motorReason as string
  const rawMotor = raw.motor;
  let motorActive = false;
  let motorReason = "none";
  if (typeof rawMotor === "string") {
    motorReason = rawMotor;
    motorActive = rawMotor !== "none" && rawMotor !== "";
  } else if (typeof rawMotor === "boolean") {
    motorActive = rawMotor;
    motorReason = typeof raw.motorReason === "string" ? raw.motorReason : "none";
  }

  const normalized: ShoeData = {
    ds: toNumber(raw.bodyTemp) ?? toNumber(raw.ds) ?? 0,
    dht: toNumber(raw.roomTemp) ?? toNumber(raw.dht) ?? 0,
    hum: toNumber(raw.humidity) ?? toNumber(raw.hum) ?? 0,
    heart,
    heartStatus: normalizeHeartStatus(raw.heartStatus, heart),
    dist: toNumber(raw.distance) ?? toNumber(raw.dist) ?? 999,
    fall: toBoolean(raw.fall) ?? false,
    motor: motorActive,
    motorReason,
    uptime: toNumber(raw.uptime) ?? 0,
    ax: accelX,
    ay: accelY,
    az: accelZ,
    accelX,
    accelY,
    accelZ,
    totalG,
  };

  if (lat !== undefined) normalized.lat = lat;
  if (lng !== undefined) normalized.lng = lng;

  return normalized;
}

export async function getShoeData(): Promise<ShoeData> {
  const isBrowser = typeof window !== "undefined";
  const mode = "live"; // Forced live data mode as requested

  if (mode === "live") {
    // Attempt to read IP from localStorage (using either our settings object or a raw key)
    let esp32ip = isBrowser ? localStorage.getItem("esp32_ip") : "";
    if (!esp32ip && isBrowser) {
      try {
        const settingsStr = localStorage.getItem("iot-shoe-settings");
        if (settingsStr) {
          esp32ip = JSON.parse(settingsStr).espIp;
        }
      } catch {
        // Ignore parse errors
      }
    }

    if (esp32ip) {
      try {
        const res = await fetch(`/api/esp?ip=${encodeURIComponent(esp32ip)}`, {
          signal: AbortSignal.timeout(4000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = normalizeShoeData(await res.json());
        lastKnownLive = data;
        return data;
      } catch {
        // On fetch error: return last known data if available
        if (lastKnownLive) {
          // The caller (hook) must detect errors to set isConnected=false.
          // By rejecting, the hook can catch, flag disconnected, and use its own last known state.
        }
        throw new Error("Live fetch failed");
      }
    } else {
      throw new Error("No ESP32 IP configured");
    }
  }

  // MOCK MODE
  t += 0.1;
  const dist = 120 + Math.sin(t * 0.5) * 90;
  const fall = Math.random() < 1 / 50; // roughly every 50 reads
  const heart = 80 + Math.sin(t * 4) * 30;
  const ax = Math.sin(t * 8) * 0.3;
  const ay = Math.cos(t * 8) * 0.2;
  const az = 1.0 + Math.sin(t * 8) * 0.15;
  const totalG = Math.sqrt(ax * ax + ay * ay + az * az);
  const bodyTemp = 33 + Math.sin(t * 0.3) * 1.5;
  const motor = dist < 30 || fall || bodyTemp > 37.5 || heart > ESP_HEART_SPIKE;

  const mockData = normalizeShoeData({
    ds: bodyTemp,
    dht: 28 + Math.sin(t * 0.2) * 2,
    hum: 62 + Math.sin(t * 0.15) * 10,
    heart,
    heartStatus: heart > ESP_HEART_SPIKE ? "spike" : "stable",
    dist: dist,
    fall: fall,
    motor: motor,
    motorReason: fall
      ? "fall"
      : dist < 30
        ? "obstacle"
        : dist < 80
          ? "near"
          : bodyTemp > 37.5
            ? "temp"
            : heart > ESP_HEART_SPIKE
              ? "heart"
              : "none",
    uptime: Math.floor((Date.now() - startTime) / 1000),
    ax,
    ay,
    az,
    totalG,
  });

  return mockData;
}
