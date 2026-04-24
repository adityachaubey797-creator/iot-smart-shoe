# Smart IoT Shoe Task Plan

## Phase 1 — Project Documentation

- Create `ARCHITECTURE.md` with the current real application architecture
- Create `DB_SCHEMA.md` documenting actual persistence surfaces and external dependencies
- Create `TASKS.md` before starting application code changes
- Keep all three documents synchronized with the final implementation

## Phase 2 — UI Foundation

- Replace the current top navigation shell with a desktop sidebar and mobile bottom navigation
- Refresh global theme tokens, spacing, typography, shadows, and page background
- Standardize shared UI primitives where needed for the new visual system
- Ensure layout works cleanly on desktop and mobile breakpoints

## Phase 3 — Dashboard Refresh

- Rework the main dashboard to be wearer-first
- Lead with daily progress, comfort, and connection context
- Group sensor information into consistent cards for wellness, safety, and device state
- Keep active alerts visible without overpowering the whole page

## Phase 4 — Secondary Screen Refresh

### Frontend Tasks

- Redesign `History` with a cleaner header, stat summary, and standardized chart cards
- Redesign `Alerts` with desktop table and mobile stacked cards
- Redesign `Activity` with refined progress, weekly chart, and comfort presentation
- Redesign `Location` with a more consistent map shell and supporting metric cards
- Redesign `Settings` into sectioned control cards with clearer actions and feedback

## Phase 5 — State and Behavior Cleanup

### Backend Tasks

- Extend `/api/sms` payload handling to include alert type, location/map context, and a compact sensor snapshot
- Use `+919628032027` as the SMS recipient when no saved emergency contact is available
- Keep Twilio integration intact and avoid changing required environment variables

### Database Tasks

- Preserve current `localStorage` key names and data shapes
- Avoid introducing a new database or cloud write path in this refresh
- Keep Firebase documented but unused unless future work explicitly integrates it
- Document the transient ESP32 telemetry contract even though readings are not persisted

### Security Tasks

- Preserve current client-to-server SMS flow without exposing secrets in the client
- Keep minimal validation and throttling in the SMS route
- Avoid introducing new persistent sensitive fields beyond current settings usage

### Telemetry Tasks

- Normalize ESP32 `ax`, `ay`, `az`, `totalG`, `heartStatus`, and `motorReason` fields in `dataSource.ts`
- Use `heartStatus` to avoid false heart spike alerts when no finger is detected
- Add room-temperature and heart-spike danger handling aligned with the ESP32 dashboard behavior
- Show every ESP32 value on the home dashboard, including accelerometer axes, total G, heart status, motor reason, uptime, and location

### Testing Tasks

- Remove current lint errors and warnings tied to UI-adjacent code where feasible
- Refactor hooks that trigger `setState` directly in mount effects
- Remove render-time state updates from pages
- Eliminate history chart sizing warnings during page render

## Phase 6 — Validation

- Run `npm run lint`
- Run `npm run build`
- Verify desktop layout at `1440x900`
- Verify mobile layout at `390x844`
- Confirm dashboard navigation is usable in both shells
- Confirm mock/live toggle, CSV export, alert filtering, test alert flow, step reset, and map rendering still work

## Phase 7 — Documentation Sync

- Update `ARCHITECTURE.md` to reflect the new sidebar/bottom-nav shell and refreshed component structure
- Update `DB_SCHEMA.md` only if implementation changes persistence behavior
- Update `TASKS.md` if scope or execution order changes during implementation
