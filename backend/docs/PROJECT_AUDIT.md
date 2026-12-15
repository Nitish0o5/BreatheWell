# BreatheWell — Phase 0 Project Audit

Source: local clone of `abishekksp14/breathewell` (`main`), inspected 2026-12-06.
Scope: `server.py` (258 lines), `db.py` (624), `tests/test_api.py`, `public/` (SPA: `app.js` 1738 lines, `data.js`, `api.js`, `components.js`, `i18n.js`, `styles.css`), `render.yaml`, `runtime.txt`, deployment docs.

Not yet done: browsing the live site screen-by-screen, screenshots, reading `app.js`/`i18n.js` line by line, hitting the production Render instance.

## 1. Architecture (verified)

- Single-page web app (vanilla JS, hash-less state routing) served as static files by `server.py` (Python stdlib `ThreadingHTTPServer`), with a JSON API under `/api/*` and SQLite (`data/breathewell.db`).
- **Auth:** bearer token (`secrets.token_urlsafe(32)`) stored in `sessions` table; web client keeps it in `localStorage`. The API is already native-client-compatible (no cookies, no CSRF concerns).
- **Decision:** no backend rewrite needed for MVP. Mobile app calls the existing API. Hardening changes (section 6) are backend work, done separately and with tests.

## 2. Route inventory (verified from `server.py`)

| Method | Path | Auth | Request | Response | Errors |
|---|---|---|---|---|---|
| GET | `/api/health` | none | – | `{status, service}` | – |
| POST | `/api/auth/register` | none | `email, password(≥4), name, age, height_cm, weight_kg, diagnosis, preferred_language(en/ta), consent_accepted` | 201 `{patient, token}` | 400 `{error}` |
| POST | `/api/auth/login` | none | `{email, password}` | `{patient, token}` | 400 "Invalid email or password." (note: 400, not 401) |
| POST | `/api/auth/demo` | none | – | `{patient, token}` | – |
| POST | `/api/auth/logout` | bearer | – | `{ok:true}` | always 200 |
| GET | `/api/me` | bearer | – | `{patient}` | 401 |
| GET | `/api/dashboard` | bearer | – | see 2.1 | 401 |
| GET | `/api/checkins` | bearer | – | `{checkins[]}` (last 30) | 401 |
| POST | `/api/checkins` | bearer | `breathing_status(usual/worse/severe), borg_score(0-10), fatigue(none/mild/moderate/severe), ready_to_exercise(yes/modified/no), cough_sputum[], notes, checkin_date?` | 201 `{checkin}` | 400 |
| GET | `/api/exercises` | bearer | – | `{logs[]}` (last 50) | 401 |
| POST | `/api/exercises` | bearer | `category(breathing/airway_clearance/aerobic/strength/mobility), exercise_id, exercise_title, duration_seconds, sets_completed, reps_completed, borg_post?, feeling, status(completed/stopped_early), completed_date?` | 201 `{log}` | 400 |
| POST | `/api/education/complete` | bearer | `{module_id}` | `{completed_education[]}` | 400 |
| POST | `/api/physio/messages` | bearer | `{subject, message, urgency(routine/urgent)}` | 201 `{message}` | 400 |
| PUT | `/api/profile` | bearer | any of name, age(18-115), height_cm, weight_kg, diagnosis, preferred_language, reminders_enabled, reminder_time, font_scale(standard/large/xlarge), audio_cues, consent_accepted, weekly_goal(1-7) | `{patient}` | 400 |
| GET | `/api/progress/export` | bearer | – | `text/csv` attachment | 401 |
| GET | anything else | none | – | static file / SPA fallback to `index.html` | – |

### 2.1 Dashboard payload
`patient, today, today_checkin, today_exercises[], weekly_sessions, weekly_goal, total_minutes, avg_borg, streak_days, weekly_bars[7]{day,date,sessions,minutes}, checkins[30], exercise_logs[60], completed_education[], physio_messages[20]`. One call powers Home, Progress, Learn state and Profile — good fit for a single TanStack Query key.

Patient object (`_serialize_patient`): `id, email, name, age, height_cm, weight_kg, bmi, diagnosis, preferred_language, reminders_enabled, reminder_time, font_scale, audio_cues, consent_accepted, weekly_goal, created_at`. **`password_hash` is not exposed** (verified).

## 3. Database (verified)
Tables: `patients`, `sessions`, `checkins`, `exercise_logs`, `education_progress` (PK patient_id+module_id), `physio_messages`. FKs on with cascade delete. Every patient-owned read/write in `db.py` is filtered by `patient_id` taken from the token — **cross-patient isolation holds for all current routes** (no route takes a record ID from the client).

## 4. Mobile-relevant frontend findings (screen inventory)

Web routes (`state.route`): `home`, `checkin`, `exercise` (hub + player), `learn`, `progress`, `profile`, plus an auth view (login / register / demo) and modals (emergency, legal). Maps naturally to bottom tabs: Home · Check-in · Exercise · Learn · Progress · Profile.

**Clinical content lives client-side** in `public/js/data.js`, not in the API: 5 exercise categories / 8 exercises (pursed-lip, diaphragmatic, ACBT, walking, sit-to-stand, seated arm raise, chest/shoulder mobility), 4 education modules, Borg descriptions, cough options, red-flag list. The mobile app must **copy this verbatim** (no rewording) and it needs clinical sign-off. Consider a shared content file or a future `/api/content` endpoint so web and mobile cannot drift.

Exercise player modes: `breathing_pacer` (inhale/hold/exhale timer), `acbt_cycle` (timed phases), `walking_timer`, `strength_reps` (set/rep counter). Optional audio cues (`audio_cues` setting). Timers run in JS `setInterval` on elapsed seconds — on Android they must survive backgrounding/screen-off (use timestamp-based elapsed time, keep-awake, not interval counting). Minimum logged duration is clamped to 30s client-side (`Math.max(30, elapsed || 120)`) — confirm intent.

i18n: English + Tamil (`en`/`ta`), `i18n.js` ~105 lines. Font scale: standard/large/xlarge (maps to Android font scaling).

## 5. Test run
`python -m unittest discover -s tests -v` (Python 3.11.9): **3 tests, all assertions pass; 1 error** from `TemporaryDirectory.cleanup()` in `tearDownClass` — `PermissionError [WinError 32]` because SQLite connections still hold the temp DB open on Windows. Test-harness issue only, not an app defect. (Tests cover happy-path API flow only; no cross-patient, expiry or invalid-input cases.)

## 6. Risks & issues found

**Release blockers**
1. **Ephemeral storage (confirmed in `DEPLOYMENT.md`, `render.yaml`):** free Render plan, no disk configured; DB resets on restart/redeploy. Unsuitable for real patient data. Needs persistent disk or managed DB + backups.
2. **Sessions never expire.** `sessions.created_at` is stored but never checked; tokens live forever until explicit logout. Add expiry/revocation, and revoke all on password change.
3. **No brute-force/rate limiting** on `/api/auth/login` or register. 4-character minimum password.
4. **Public demo login** (`/api/auth/demo`) works in any deployment and hands out a session for a seeded patient. Must be disabled/flag-gated for a production patient build. Demo credentials are public (`ravi.kumar@breathewell.demo` / `breathewell`).
5. **Fabricated clinician response:** `POST /api/physio/messages` generates an automatic "reply" attributed to "On-Call Respiratory Team"/"Physiotherapy Care Team", and for urgent messages promises "A physiotherapist will contact you within 30 minutes." No clinician workflow exists behind this. This is a **clinical-safety risk** for a real deployment; needs clinical-owner decision before any patient-facing release (clear "this is not monitored" wording, or a real escalation path).

**Backend defects / hardening (non-blocking for dev)**
6. Login failure returns HTTP 400, not 401. Client must key off message/status accordingly (or fix server).
7. Unhandled exceptions: `int(data.get("age"))` etc. raise `ValueError` → 400 OK, but `TypeError` (e.g. non-string email, list age) → 500 with `str(exc)` leaked in the response. `PUT /api/profile` only catches `ValueError` (a `TypeError` kills the handler). `GET` routes have no try/except. `/api/auth/logout` and unauthenticated paths fine.
8. `Content-Length` parsed with bare `int()`; no max body size.
9. Register: `consent_accepted` defaults to **True** when omitted; consent is effectively not enforced server-side. Weights/height/age not range-validated on register (only on profile update). `checkin_date` / `completed_date` accepted unvalidated from client (free-form strings; can corrupt weekly/streak logic and ordering).
10. Static serving path check uses `str.startswith` on resolved path (prefix-sibling dirs bypass is theoretically possible, e.g. `public_evil`); low risk here but easy to fix with `Path.is_relative_to`.
11. No CORS headers (fine for native app; relevant only if a web/Expo-web client is used). No security headers. TLS relies on Render's edge.
12. `Cache-Control: no-store` set for JSON but not for CSV export (sensitive health data).
13. SQLite: new connection per call, no WAL, no migrations framework (schema is `CREATE IF NOT EXISTS` only — any schema change needs a migration plan).
14. Dates use server-local `datetime.now()` for "today", weekly window and streaks; patient timezone (India vs. server in Oregon) will produce wrong "today"/week boundaries. Mobile should send local date explicitly (API already accepts `checkin_date`/`completed_date`), but `GET /api/dashboard` has no date parameter — needs a backend change.
15. Duplicate-write risk: POST endpoints are not idempotent; mobile must not auto-retry them (offline queue needs client-generated IDs first).

**Mobile-side considerations**
- Token must go in `expo-secure-store`, not AsyncStorage.
- CSV export: use `expo-file-system` + `expo-sharing`; file contains health data, write to cache and delete after share.
- Cleartext/HTTP: production must be HTTPS only; for local dev against `http://10.0.2.2:8080` use a debug-only network config.
- Server `HOST` defaults to `127.0.0.1`; physical-device testing needs `HOST=0.0.0.0` on the LAN or a tunnel.

## 7. Open questions for the product owner
1. Is this real-patient or demo/academic only? (decides items 1, 4, 5)
2. Who is the clinical reviewer for `data.js` content and the red-flag/emergency text?
3. What should the "message physiotherapist" feature actually do in production?
4. Offline use required (exercise logging without signal)?
5. Play Store release or direct APK distribution?
6. Is Tamil required at launch?
7. Where should the mobile project live (separate repo vs. folder alongside backend)?

## 8. Recommended next steps
1. Fix the test-teardown issue (close DB / `ignore_cleanup_errors=True`) and add contract tests: invalid input, 401 on every protected route, cross-patient isolation, token after logout.
2. Small, approved backend changes: session expiry, login 401, TypeError → 400, date handling, demo-endpoint gate. (Needs your go-ahead — backend changes were scoped as a deliberate step in PLAN.md.)
3. Phase 1: confirm navigation map (6 tabs above) and design tokens by lifting colors/typography from `styles.css`.
4. Phase 2: scaffold Expo TypeScript app in `C:\Studies\Physio app\breathewell-android` (sibling of the backend clone, per PLAN.md section 6 guidance). Requires Node/npm — not yet verified on this machine.

## 9. Backend hardening applied (2026-12-06)

Tests: 8 pass (3 original + 5 new: auth required on all protected routes, cross-patient isolation, invalid input → 400, login 401 + rate limit, expired session).

| Audit item | Change |
|---|---|
| 2 Session expiry | Sessions expire after 30 days (`BREATHEWELL_SESSION_TTL_DAYS`); expired tokens are deleted and return 401 |
| 3 Brute force | 5 failed logins per email per 15 min → 429 (in-memory, per process; resets on restart) |
| 4 Demo login | Set `BREATHEWELL_DISABLE_DEMO=1` to make `/api/auth/demo` return 403. **Default unchanged (enabled)** so the web demo keeps working; set the flag in any real deployment |
| 6 Login status | Bad credentials now 401 (web client does not special-case status; no regression) |
| 7 Error handling | Wrong-typed input → 400 "Invalid request data."; unexpected errors → generic 500 (no exception text leaked), logged server-side; all verbs routed through one handler |
| 8 Body limits | Invalid Content-Length → 400; bodies over 1 MB rejected |
| 9 Validation | Register clamps age/height/weight like profile update; `checkin_date`/`completed_date` must be `YYYY-MM-DD` |
| 10 Static path | `is_relative_to` instead of `startswith` |
| 12 CSV | `Cache-Control: no-store` added |
| Tests | DB connections now closed after each `with`; fixes the Windows teardown error |

**Still open (deliberately not changed):** persistent storage (1), physio auto-reply wording (5, clinical decision), consent defaulting to true when omitted (9, web client behaviour needs checking), timezone-aware "today" on `/api/dashboard` (14, needs API design), idempotency for offline writes (15), schema migrations (13).
