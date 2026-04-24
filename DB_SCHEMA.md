# Smart IoT Shoe Persistence Schema

## Overview

The current application does not use a relational database or a fully wired cloud database. Active persistence is split across browser `localStorage`, one in-memory server cache, and external providers.

This document describes the real persistence model that exists today.

## Normalization Strategy

- Browser persistence is denormalized and key-value oriented because the app is currently single-user and client-first.
- Each `localStorage` key stores one isolated concern to keep reads and writes simple.
- Alert entries embed location metadata directly to avoid cross-key joins.
- The SMS route keeps transient dedupe state in memory because the throttle only needs process-local lifetime.
- No cross-entity referential enforcement exists yet; when a true database is introduced, settings, alerts, activity history, and location history should be split into normalized tables.

## Active Storage Surfaces

### Table: `iot-shoe-settings`

Type: Browser `localStorage` JSON object

| Column | Type | Description |
|------|------|-------------|
| espIp | string | ESP32 host or URL for live polling |
| obstacleThreshold | number | Warning threshold in centimeters |
| tempThreshold | number | Body temperature danger threshold in Celsius |
| heartSpikeThreshold | number | Raw ADC spike threshold |
| soundEnabled | boolean | Enables browser audio alerting |
| emergencyContact | string | Phone number used for SMS alerts; empty values fall back to `+919628032027` |
| stepGoal | number | Daily steps goal |
| strideLength | number | Estimated stride length in meters |
| weightKg | number | User weight used for calorie estimation |
| notificationsEnabled | boolean | Browser notification preference |

Indexes:

- Primary key is the storage key name itself: `iot-shoe-settings`

Constraints:

- Stored JSON should be parseable
- Missing fields are backfilled from `DEFAULT_SETTINGS`
- No server-side validation currently exists for persisted values

Relationships:

- Referenced by `useSettings`
- Read indirectly by `dataSource.ts` and `useAlerts`
- Read by the dashboard SMS escalation flow; blank or missing values use the default recipient

### Table: `iot-shoe-alerts`

Type: Browser `localStorage` JSON array of alert objects

| Column | Type | Description |
|------|------|-------------|
| id | string | Client-generated unique identifier |
| type | string | Alert type such as `body_temp`, `fall`, `obstacle` |
| value | string | Human-readable sensor value summary |
| timestamp | string | ISO timestamp when alert was logged |
| severity | string | `warning` or `danger` |
| location.lat | number | Optional latitude captured at alert time |
| location.lng | number | Optional longitude captured at alert time |
| location.address | string | Optional reverse-geocoded address |

Indexes:

- Primary key is the `id` field inside each entry
- Array order acts as a descending timestamp index, newest first

Constraints:

- Max 100 entries retained
- Duplicate alert types are suppressed within 30 seconds in runtime memory
- Entries are accepted only when the parsed stored value is an array

Relationships:

- Produced by `useAlerts`
- Consumed by alerts page and dashboard banners

## Telemetry Contract

The ESP32 `/data` endpoint is not persisted as a table, but the dashboard treats it as the live device-reading schema.

### Entity: `shoe_reading`

Type: ESP32 JSON response or mock object normalized by `src/lib/dataSource.ts`

| Column | Type | Description |
|------|------|-------------|
| ds | number | DS18B20 body temperature in Celsius |
| dht | number | DHT11 room temperature in Celsius |
| hum | number | DHT11 humidity percentage |
| heart | number | Raw heart sensor ADC value |
| heartStatus | string | `no_finger`, `stable`, or `spike` from the ESP32 heart logic |
| dist | number | Ultrasonic distance in centimeters |
| fall | boolean | Fall detection state |
| motor | boolean | Vibration motor active state |
| motorReason | string | Motor trigger reason such as `fall`, `obstacle`, `near`, `temp`, `heart`, or `none` |
| ax | number | ESP32 accelerometer X-axis value in g |
| ay | number | ESP32 accelerometer Y-axis value in g |
| az | number | ESP32 accelerometer Z-axis value in g |
| accelX | number | Normalized X-axis alias used by step detection |
| accelY | number | Normalized Y-axis alias used by step detection |
| accelZ | number | Normalized Z-axis alias used by step detection |
| totalG | number | Total acceleration magnitude in g |
| lat | number | Optional GPS latitude |
| lng | number | Optional GPS longitude |
| uptime | number | ESP32 uptime in seconds |

Constraints:

- Live readings are transient and are not stored directly.
- `dataSource.ts` normalizes `ax/ay/az` into `accelX/accelY/accelZ` for app compatibility.
- `heartStatus` suppresses false heart alerts when the ESP32 reports `no_finger`.
- `totalG` may be computed in the app when the device omits it.

### Table: `shoe_steps_today`

Type: Browser `localStorage` scalar string

| Column | Type | Description |
|------|------|-------------|
| value | integer string | Persisted current-day step total |

Indexes:

- Primary key is the storage key name itself

Constraints:

- Parsed with base-10 integer conversion
- Reset to `0` when the saved date no longer matches the current day

Relationships:

- Used by `useSteps`

### Table: `shoe_steps_date`

Type: Browser `localStorage` scalar string

| Column | Type | Description |
|------|------|-------------|
| value | string | `Date.toDateString()` value associated with the step counter |

Indexes:

- Primary key is the storage key name itself

Constraints:

- Compared against the browser’s current local date

Relationships:

- Paired with `shoe_steps_today`

### Table: `shoe_trail`

Type: Browser `localStorage` JSON array

| Column | Type | Description |
|------|------|-------------|
| lat | number | Latitude |
| lng | number | Longitude |
| timestamp | string | ISO-serializable timestamp for each trail point |

Indexes:

- Ordered array acts as chronological index

Constraints:

- Max 300 points retained
- Parsed stored data must be an array

Relationships:

- Produced and consumed by `useLocation`
- Rendered by `LocationMap`

### Table: `data_mode`

Type: Browser `localStorage` scalar string

| Column | Type | Description |
|------|------|-------------|
| value | string | `mock` or `live` |

Indexes:

- Primary key is the storage key name itself

Constraints:

- Defaults to `mock` when absent

Relationships:

- Read by `dataSource.ts`
- Written from settings UI

### Table: `esp32_ip`

Type: Browser `localStorage` scalar string

| Column | Type | Description |
|------|------|-------------|
| value | string | Raw ESP32 host/IP shortcut used by the live data fetcher |

Indexes:

- Primary key is the storage key name itself

Constraints:

- Optional
- Falls back to the structured settings object if missing

Relationships:

- Read by `dataSource.ts`
- Written from settings UI

## In-Memory Runtime Store

### Table: `recentAlerts`

Type: Server process memory `Map<string, number>`

| Column | Type | Description |
|------|------|-------------|
| key | string | SMS message text used for dedupe |
| value | number | Unix timestamp of last send |

Indexes:

- Native map key lookup on message string

Constraints:

- Duplicate SMS messages are throttled for 60 seconds
- State is lost on server restart or redeploy

Relationships:

- Used only by `/api/sms`

## External Providers

### Twilio Messages

| Field | Type | Description |
|------|------|-------------|
| body | string | Formatted danger alert message |
| from | string | Configured Twilio sender number |
| to | string | Emergency contact destination or default `+919628032027` |

Constraints:

- Only danger alerts are sent
- Requires environment variables for credentials and sender number
- Message text includes alert type, alert value, location coordinates/map URL when available, and a compact sensor snapshot

### Firebase Realtime Database Configuration

Current status:

- Firebase app and database client are initialized in `src/lib/firebase.ts`
- No active hooks, routes, or pages read or write database records

Documented external config fields:

| Column | Type | Description |
|------|------|-------------|
| apiKey | string | Firebase API key |
| authDomain | string | Firebase auth domain |
| databaseURL | string | Realtime Database URL |
| projectId | string | Firebase project id |

## Relationships Summary

```text
iot-shoe-settings
  -> influences alert thresholds, step goal, stride length, weight, sound, notifications

iot-shoe-alerts
  -> stores alert rows with embedded location snapshot

shoe_steps_today + shoe_steps_date
  -> pair to maintain daily step count reset behavior

shoe_trail
  -> stores location history for the map trail

data_mode + esp32_ip
  -> control telemetry acquisition path

recentAlerts
  -> throttles duplicate Twilio messages
```

## Future Normalized Database Direction

If the app adopts a real backend database later, the normalized target should likely be:

- `users`
- `devices`
- `device_readings`
- `alerts`
- `alert_notifications`
- `user_settings`
- `step_daily_summaries`
- `location_trail_points`

That database does not exist today and is intentionally not assumed by the current implementation.
