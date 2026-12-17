# SmartDood — SmartGrade web client

Modern multi-device web UI for SmartGrade / Dealor water heaters. Uses the same cloud API as the official Android app (`il.co.dealor`).

## Run

```bash
cd smartgrade-web
npm install
npm run dev
```

## Auth (no SMS)

The SmartGrade cloud still needs your account JWT, but the UI does **not** use SMS.

1. Preferred: create `smartgrade-web/.env.local`:

```env
VITE_USER_JWT=paste-jwt-here
VITE_USER_ID=your-user-id
```

Restart `npm run dev` — the app opens straight to the heater.

2. Or paste JWT once on `/connect` (saved in the browser).

How to get the JWT once: from a logged-in official SmartGrade install (SharedPreferences key `USER_TOKEN` / field `jwt`), or from a captured login response.

## What improved vs official app

- No SMS login loop — house credentials once
- Large one-tap heater ON/OFF on the home screen
- Schedules show a clear **מחיקה** (delete) button — not swipe-only
- Works in any modern browser (multi-device)
- Hebrew RTL UI

## Connection (from reverse engineering)

| Channel | Endpoint |
|---------|----------|
| REST | `https://api.iotechv.com/` |
| MQTT status | `tcp://vernemq.iotechv.com:1883` (browser needs WebSocket URL in `VITE_MQTT_URL`) |
| Power | `POST /api/v1/devices/{id}/power` `{ "power_on": true }` |
| Delete schedule | `DELETE /api/v1/devices/{id}/timers/{timer_id}` |

See `../REVERSE_ENGINEERING.md` for the full APK analysis.
