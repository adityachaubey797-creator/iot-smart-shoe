# Smart IoT Shoe Architecture

## System Overview

Smart IoT Shoe is a Next.js 16 App Router dashboard for monitoring telemetry from an ESP32-powered wearable shoe. The app can run in two modes:

- Mock mode for simulated sensor readings in the browser
- Live mode for polling an ESP32 `/data` endpoint over the local network

The product is currently frontend-heavy. Persistent state lives primarily in browser `localStorage`, alert delivery uses a Next.js route handler that sends SMS through Twilio, and Firebase is configured but not yet integrated into active data flows.

## High Level Architecture

```text
ESP32 `/data` JSON / Mock Generator
        |
        v
  src/lib/dataSource.ts
  (normalizes ESP32 fields such as ax/ay/az, totalG, heartStatus)
        |
        v
  src/hooks/useShoeData.ts
        |
        +--------------------+
        |                    |
        v                    v
  Dashboard Routes      Derived Hooks
  (App Router pages)    useSteps / useAlerts / useLocation / useHistory / useSettings
        |                    |
        +---------+----------+
                  |
                  v
          Shared UI Components
                  |
                  v
          Browser localStorage

Danger alerts
  -> src/app/api/sms/route.ts
  -> Twilio API
  -> configured emergency contact or default +919628032027
```

## Frontend Architecture

- Framework: Next.js 16 App Router with React 19 client components for dashboard screens
- Styling: Tailwind CSS v4, Base UI primitives, custom theme tokens in `src/app/globals.css`
- Animation: `framer-motion` route template transitions
- Visualization: Recharts for history and activity charts
- Maps: `react-leaflet` with dynamic import to avoid SSR issues

### Route Structure

- `src/app/layout.tsx`: root HTML shell, metadata, global fonts, theme background
- `src/app/(dashboard)/layout.tsx`: dashboard shell for shared navigation and page framing
- `src/app/(dashboard)/page.tsx`: main live dashboard with summary cards and full ESP32 telemetry packet
- `src/app/(dashboard)/alerts/page.tsx`: alert history
- `src/app/(dashboard)/history/page.tsx`: sensor charts and CSV export
- `src/app/(dashboard)/activity/page.tsx`: steps, calories, comfort, weekly chart
- `src/app/(dashboard)/location/page.tsx`: live map and geolocation data
- `src/app/(dashboard)/settings/page.tsx`: local configuration and testing utilities
- `src/app/api/sms/route.ts`: server route for Twilio-based SMS dispatch

### Shared UI Layer

- `src/components/`: dashboard-specific building blocks such as `Navbar`, `PageHeader`, `SensorCard`, `AlertBanner`, `StatusBadge`, `LocationMap`
- `src/components/ui/`: reusable Base UI/Tailwind primitives such as `Button`, `Card`, `Input`, `Slider`, `Switch`, `Table`, `Badge`

### Shell Behavior

- Desktop uses a persistent left sidebar for primary navigation and device status
- Mobile uses a compact top status header plus a labeled bottom navigation bar
- Route pages render inside a shared content frame with responsive max widths and bottom spacing that accounts for the mobile nav

## Backend Architecture

There is no traditional application backend or database layer yet. Server-side behavior is limited to:

- Next.js route handler for SMS sending
- Environment-backed Twilio credentials
- Optional Firebase initialization file, currently unused by active app flows

The route handler accepts a JSON payload from the client, validates minimum fields, falls back to the default emergency recipient when a contact is not configured, rate-limits duplicate danger messages in memory, formats the outgoing SMS body with alert type and location/map context, and forwards the message to Twilio.

## Service Layers

### Data Source Layer

- `src/lib/dataSource.ts`
- Decides between mock and live telemetry
- Reads `data_mode`, `esp32_ip`, and fallback settings from `localStorage`
- Polls the ESP32 `/data` endpoint or generates mock telemetry
- Normalizes the ESP32 sketch payload so `ax/ay/az`, `totalG`, `heartStatus`, and `motorReason` are available to dashboard, step, alert, and history flows

### State and Derivation Layer

- `useShoeData`: polling, connectivity, loading, last-updated tracking
- `useSettings`: user configuration persistence
- `useAlerts`: alert history, deduplication, notifications, audio alerting
- `useSteps`: step detection, goal progress, calorie and distance estimation
- `useHistory`: in-memory chart series accumulation
- `useLocation`: geolocation watch, reverse geocoding, trail persistence

### Presentation Layer

- Route pages compose hooks and shared components
- Shared UI primitives enforce consistent spacing, inputs, tables, and cards
- App Router layout/template files provide shared shell and transitions

### Notification Layer

- `checkAlerts` in `src/lib/thresholds.ts` derives active warning/danger states
- Client pages log alerts into browser storage
- Danger alerts trigger `/api/sms` with the configured contact or the default `+919628032027`
- SMS bodies include alert type, current location coordinates/map URL when available, and a compact sensor snapshot
- Browser notifications and Web Audio beeps are handled on the client

## API Flow

### Telemetry Read Flow

1. A dashboard page mounts and calls `useShoeData(intervalMs)`.
2. `useShoeData` calls `getShoeData()`.
3. `getShoeData()` reads the selected data mode.
4. In mock mode it returns generated telemetry.
5. In live mode it requests `http://<ESP32_IP>/data` and normalizes the ESP32 field names into the app data model.
6. Hook state updates trigger route-level rendering and downstream derived hooks.

### Alert and SMS Flow

1. Dashboard reads current telemetry.
2. `checkAlerts(data, settings)` returns active alerts.
3. `useAlerts.addAlert()` stores new alerts in local storage and may show browser/audio notifications.
4. For danger alerts, the client posts to `/api/sms` with the alert label, sensor value, location, and telemetry snapshot.
5. The route handler uses the saved emergency contact or default `+919628032027`, rate-limits duplicates in memory, and forwards the SMS through Twilio.

### Location Flow

1. `useLocation()` prefers ESP32 GPS if available.
2. Otherwise it falls back to browser geolocation watch.
3. Coordinates are optionally reverse-geocoded through Nominatim.
4. Trail points are persisted locally and rendered by Leaflet.

## Database Interaction

The app currently has no relational or document database in active use.

Current persistence layers are:

- Browser `localStorage` for settings, alerts, daily steps, and location trail
- In-memory `Map` inside the SMS route for duplicate-message throttling
- External Twilio service for outbound SMS delivery
- Firebase config scaffold present but not queried or mutated by current routes/hooks

## Folder Structure

```text
src/
  app/
    layout.tsx
    globals.css
    (dashboard)/
      layout.tsx
      template.tsx
      loading.tsx
      page.tsx
      alerts/page.tsx
      history/page.tsx
      activity/page.tsx
      location/page.tsx
      settings/page.tsx
    api/
      sms/route.ts
  components/
    AlertBanner.tsx
    LocationMap.tsx
    Navbar.tsx
    PageHeader.tsx
    SensorCard.tsx
    StatusBadge.tsx
    ui/
  hooks/
    useAlerts.ts
    useHistory.ts
    useLocation.ts
    useSettings.ts
    useShoeData.ts
    useSteps.ts
  lib/
    dataSource.ts
    defaults.ts
    firebase.ts
    formatters.ts
    thresholds.ts
    utils.ts
  types/
    shoe.ts
public/
  manifest.json
```

## Component Interaction Summary

- App Router pages consume hook data and render shared components.
- Shared components do not own source-of-truth business state; they render derived values and trigger callbacks.
- Hooks coordinate browser persistence, sensor polling, and lightweight side effects.
- The SMS route is only invoked from the client when danger alerts require escalation.
- All current stateful user data remains local to the browser unless explicitly sent to Twilio.
