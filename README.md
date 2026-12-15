# BreatheWell

COPD pulmonary telerehabilitation: a Python/SQLite backend plus a native Android app (Expo / React Native).

> **Status: development / pilot preparation. Not yet cleared for real patient use.** See
> [`backend/docs/PROJECT_AUDIT.md`](backend/docs/PROJECT_AUDIT.md) for the security and clinical-safety
> findings, and [`PLAN.md`](PLAN.md) for the project plan.

## Layout

| Folder | What it is |
|---|---|
| [`backend/`](backend) | Python standard-library HTTP server + SQLite. JSON API under `/api/*`, plus the original web client in `public/`. |
| [`mobile/`](mobile) | Android app (Expo SDK 58, TypeScript, Expo Router). Talks to the backend over HTTPS + bearer token. |
| [`PLAN.md`](PLAN.md) | Project plan and engineering brief. |

The backend started from <https://github.com/abishekksp14/breathewell>; the changes made here (session expiry, login
rate-limiting, input validation, tests) are listed in section 9 of the audit.

## Run locally

Backend (Python 3.11+, no dependencies):

```bash
cd backend
python server.py                      # http://127.0.0.1:8080
python -m unittest discover -s tests  # tests
```

Mobile app (Node 22.13+ recommended):

```bash
cd mobile
cp .env.example .env                  # set EXPO_PUBLIC_API_URL to your backend
npm install
npx expo start --lan                  # scan the QR code with Expo Go
```

Use `HOST=0.0.0.0` for the backend when testing on a physical phone, and make sure the phone and computer are on the same
network (many campus/guest Wi-Fi networks block this; use a hotspot or home router).

## Before real patients use it

- Persistent, backed-up database and an HTTPS host (the free Render tier loses data on restart).
- Set `BREATHEWELL_DISABLE_DEMO=1` on the server and remove `usesCleartextTraffic` from `mobile/app.json`.
- Clinical review of all exercise/safety wording; replace the automatic physio-message replies with a monitored process.
- Consent screen, privacy notice, password reset and account deletion.
- Data-protection / ethics approvals for the pilot.

The demo account (`ravi.kumar@breathewell.demo` / `breathewell`) is public sample data only. Never commit real patient
data, passwords, signing keys or `.env` files.
