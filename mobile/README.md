# BreatheWell Android (Expo / React Native)

Native client for the BreatheWell COPD telerehabilitation backend (`../breathewell`).
See `../PLAN.md` and `../breathewell/docs/PROJECT_AUDIT.md`.

## Run
1. Start the backend: `python server.py` in `../breathewell` (use `HOST=0.0.0.0` for a physical device).
2. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL`
   (`http://10.0.2.2:8080` = Android emulator; use your PC's LAN IP for a device).
3. `npm install` then `npx expo start` (needs a development build for native modules).

## Notes
- Requires Node >= 22.13 for SDK 58 (Node 20 works with warnings).
- `usesCleartextTraffic` is enabled in app.json for local HTTP dev. **Remove it for release builds**; production must be HTTPS.
- Auth token is stored in expo-secure-store. Writes are never auto-retried (backend is not idempotent).
- Checks: `npm run typecheck`, `npx expo-doctor`.
