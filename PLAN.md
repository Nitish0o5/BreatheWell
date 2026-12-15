# BreatheWell Android — Project Plan & Engineering Brief

> **Purpose:** Convert the existing BreatheWell COPD pulmonary telerehabilitation web application into a polished, native-feeling Android application, preserving its established clinical workflows and backend behaviour while redesigning the user experience for mobile.

**Repository:** https://github.com/abishekksp14/breathewell  
**Current web deployment:** https://breathewell.onrender.com/  
**Target platform:** Android  
**Product direction:** Native mobile redesign  
**Initial implementation preference:** React Native + Expo (subject to repository and integration audit)  
**Status:** Planning / discovery

---

## 1. Project overview

BreatheWell is described in the existing repository as a full-stack clinical web application for **home-based COPD (chronic obstructive pulmonary disease) pulmonary telerehabilitation**.

The product aims to help patients engage with rehabilitation activities from home. The Android app should make the existing experience easier to use on a phone, with clear navigation, accessible controls, readable health information, and reliable handling of patient data.

The mobile app is an evolution of the existing product, not a new product with unrelated workflows.

### Product tagline

“Breathe better. Move better. Live better.”

### Core project objective

Build an Android application that:
- Reproduces the useful capabilities of the existing BreatheWell website.
- Uses a mobile-first, native-feeling interface rather than simply displaying the website in a WebView.
- Reuses the existing backend and data model where practical.
- Preserves existing patient accounts and workflows where technically possible.
- Is testable on physical Android devices and can be packaged as an APK/AAB.

---

## 2. Verified facts from the repository

The following details were visible in the public GitHub repository and README at the time this plan was prepared:

| Area | Verified information |
|---|---|
| Repository | `abishekksp14/breathewell` |
| Visibility | Public |
| Default branch | `main` |
| Repository commits shown | 2 |
| Product | BreatheWell — COPD Pulmonary Telerehabilitation Web Application |
| Backend entry point | `server.py` |
| Database module | `db.py` |
| Database technology | SQLite (`sqlite3`) |
| HTTP server | Python standard-library `http.server` |
| Python dependencies | README says no external packages are required for the backend |
| Runtime file | `runtime.txt` exists |
| Deployment configuration | `render.yaml` exists |
| Deployment documentation | `DEPLOYMENT.md` exists |
| Quick-start documentation | `QUICKSTART.md` exists |
| Tests | `tests/` directory exists; README gives `python3 -m unittest discover -s tests -v` |
| Static/public assets | `public/` directory exists |
| Demo patient | `ravi.kumar@breathewell.demo` |
| Demo password | `breathewell` |
| Demo access | README mentions a Demo Sign In option and pre-seeded rehabilitation data |
| New patient flow | README mentions registration through “Get Started” |

**Important:** The demo credentials are public demo credentials documented by the repository. Do not use them for real patient information. Do not commit real patient data, passwords, API keys, signing keys, or production secrets.

### Repository files visible at root

```text
breathewell/
├── public/
├── tests/
├── .gitignore
├── DEPLOYMENT.md
├── QUICKSTART.md
├── README.md
├── db.py
├── render.yaml
├── requirements.txt
├── runtime.txt
└── server.py
```

This is only the root-level structure visible from GitHub. The contents of `public/`, `tests/`, and the Python files must be inspected locally before implementation decisions are finalized.

---

## 3. Current architecture — preliminary understanding

The repository README describes a lightweight Python application:

```text
Browser
  |
  | HTTP requests
  v
Python HTTP server (server.py)
  |
  +---- SQLite database (db.py / sqlite3)
  |
  +---- Static web assets (public/)
```

The web application is deployed on Render, with `render.yaml` and deployment instructions in the repository.

### What is known
- The backend entry point is `server.py`.
- SQLite is used for persistence.
- The Python standard library provides the HTTP server and database interface.
- The public web assets are stored in `public/`.

### What must be verified from source
- Exact HTTP routes and request/response formats.
- Whether the server exposes JSON APIs or mainly serves HTML pages/forms.
- Session and authentication implementation.
- Password hashing and session expiry behaviour.
- Database schema, migrations, seed data, and relationships.
- Patient profile fields and data sensitivity.
- Rehabilitation modules, exercise/session flows, progress tracking, and reports.
- File uploads, media, charts, and any browser-specific functionality.
- Render deployment configuration, persistent disk configuration, and SQLite durability.
- CORS, HTTPS, CSRF, rate limiting, and other security controls.

**Architecture decision is not final until this audit is complete.** A browser-oriented server may need a clean JSON API layer before a native client can integrate safely and reliably.

---

## 4. Android app product requirements

The app should preserve every existing feature that is confirmed in the web application. The list below is an audit checklist and proposed mobile information architecture, not a claim that every item already exists.

### 4.1 Authentication and onboarding
- Existing patient sign-in.
- New patient registration, if supported by the current application.
- Secure session handling.
- Clear validation and error messages.
- Sign-out.
- Password reset/recovery only if an appropriate backend flow exists or is implemented.
- Demo access only in development/demo environments; never expose demo shortcuts in a production patient build without an explicit product decision.

### 4.2 Patient home/dashboard
- A clear welcome and patient overview.
- Important rehabilitation actions surfaced prominently.
- Progress and activity summaries that match the existing product.
- Helpful empty, loading, offline, and error states.
- Avoid presenting fabricated or clinically misleading metrics.

### 4.3 Rehabilitation and exercise workflows
- Rebuild the existing rehabilitation activities after auditing the web app.
- Provide readable instructions and accessible controls.
- Support the exact existing completion, tracking, and history behaviour.
- Make timers, media, and session controls resilient to app backgrounding where relevant.
- Do not invent exercise prescriptions, clinical thresholds, or medical advice.
- Clinical content and calculations must be reviewed by the appropriate clinical/product owner.

### 4.4 Progress and history
- Display only data already supported by the backend.
- Preserve dates, units, and definitions.
- Explain missing data rather than treating it as zero.
- Ensure patient-specific records are never mixed across accounts.

### 4.5 Profile and settings
- Show and edit only fields supported by existing backend rules.
- Provide account/session controls.
- Include privacy and support information when supplied by the product owner.

### 4.6 Accessibility and usability
- Large touch targets and readable typography.
- Strong text/background contrast.
- Screen-reader labels and logical focus order.
- Avoid colour as the only indicator of status.
- Support system font scaling where practical.
- Clear confirmation for destructive or irreversible actions.

---

## 5. Proposed mobile technology

### Primary recommendation: React Native + Expo

| Layer | Proposed choice | Reason |
|---|---|---|
| Mobile app | React Native | Native Android UI components and mature ecosystem |
| Tooling/build | Expo + EAS Build | Simplifies development and Android packaging |
| Language | TypeScript | Safer API models and maintainable code |
| Navigation | Expo Router or React Navigation | Structured screen navigation |
| API | `fetch` or Axios | Connect to the existing backend |
| Server state | TanStack Query (if useful) | Caching, retries, loading/error states |
| Local preferences | SecureStore / AsyncStorage as appropriate | Store only data suitable for local persistence |
| Authentication secrets | Expo SecureStore or equivalent secure storage | Avoid storing tokens in plain text |
| Testing | Jest / React Native Testing Library / device tests | Unit and UI validation |
| Android packaging | EAS Build | APK for direct testing; AAB for Play Store distribution |

Dependencies will be selected only after checking the installed toolchain and backend requirements. Keep the initial app lean.

### Backend strategy

**Preferred:** Keep the current Python + SQLite backend initially, and expose/organize authenticated JSON endpoints for the mobile app.

Do not migrate databases or rewrite the backend just to begin mobile UI development.

Potential later improvements, subject to audit:
- Add versioned `/api/v1/` endpoints.
- Standardize JSON error responses and validation.
- Add secure token-based authentication or another well-designed mobile-compatible session approach.
- Add database backup and restore procedures.
- Evaluate a production database suitable for concurrent use and deployment durability if SQLite/Render constraints make it necessary.

A native app must not attempt to connect directly to the SQLite database. All access must go through authenticated backend APIs over HTTPS.

---

## 6. Proposed mobile project structure

The exact structure may be adjusted to match the selected Expo Router version and existing feature set.

```text
breathewell-android/
├── app/
│   ├── _layout.tsx
│   ├── index.tsx
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   ├── login.tsx
│   │   └── register.tsx
│   └── (app)/
│       ├── _layout.tsx
│       ├── dashboard.tsx
│       ├── rehabilitation/
│       ├── progress/
│       └── profile/
├── src/
│   ├── api/
│   │   ├── client.ts
│   │   ├── auth.ts
│   │   └── ...
│   ├── components/
│   ├── features/
│   ├── hooks/
│   ├── navigation/
│   ├── theme/
│   ├── types/
│   ├── utils/
│   └── validation/
├── assets/
├── docs/
├── __tests__/
├── app.json
├── package.json
├── tsconfig.json
└── PLAN.md
```

Keep the mobile project in a separate directory/repository unless there is a deliberate reason to use a monorepo. Do not mix generated Expo files into the existing Python backend root without agreeing on the repository layout.

---

## 7. API integration plan

First inspect `server.py` and document every route. Classify each route:

1. Static page or asset route.
2. Authentication/session route.
3. Patient/profile route.
4. Rehabilitation activity route.
5. Progress/history route.
6. Administrative or internal route.
7. Health-check/deployment route.

For each mobile-facing endpoint, document:

| Contract item | Required detail |
|---|---|
| Method + path | e.g. `GET /api/v1/...` |
| Authentication | Public, session, or bearer token |
| Request | JSON schema and validation |
| Response | Success JSON schema |
| Errors | Status codes and stable error format |
| Ownership | Which authenticated patient can access the record |
| Tests | Positive, invalid, unauthorized, and cross-patient cases |

Do not guess endpoint names or payloads. Derive them from source and tests.

### API client requirements
- One configured base URL per environment.
- HTTPS in production.
- Centralized request and response handling.
- Safe token/session storage.
- Request timeouts and sensible retry rules.
- No retry of unsafe write operations unless idempotency is guaranteed.
- Clear handling of `401`, `403`, `404`, `422`, and `5xx` responses.
- Never log passwords, access tokens, or patient health information.

---

## 8. Data privacy, security, and clinical safety

BreatheWell handles a healthcare-related use case. Privacy and correctness are release blockers, not optional polish.

### Security requirements
- Never hardcode production credentials or secrets.
- Keep `.env` files and signing credentials out of Git.
- Validate authorization on the backend for every patient-specific record.
- Do not rely on hidden mobile UI controls as access control.
- Use HTTPS for all production traffic.
- Use secure password hashing on the server; verify the existing implementation.
- Protect sessions/tokens and implement expiry/revocation.
- Avoid storing sensitive health information locally unless there is a clear requirement and an approved protection strategy.
- Avoid sensitive information in analytics, crash reports, notifications, and logs.
- Add rate limiting and abuse protection where appropriate.
- Review CORS/CSRF protections according to the actual authentication architecture.
- Back up the database and test restoration.
- Define retention, deletion, and consent requirements with the product owner.

### Clinical safety requirements
- Do not create new clinical recommendations or modify exercise protocols during UI conversion.
- Preserve units, labels, and calculation logic.
- Have qualified clinical stakeholders review patient-facing exercise guidance and alerts.
- Clearly distinguish educational information from diagnosis or emergency guidance.
- Do not imply that the app replaces professional medical care.
- Define what the app should do if a patient reports symptoms or an urgent concern with the clinical owner.

---

## 9. Development phases and deliverables

### Phase 0 — Repository and product audit
- [ ] Clone the repository and inspect all files.
- [ ] Read `README.md`, `QUICKSTART.md`, and `DEPLOYMENT.md`.
- [ ] Inspect `server.py`, `db.py`, `requirements.txt`, `runtime.txt`, and `render.yaml`.
- [ ] Inspect all files in `public/` and `tests/`.
- [ ] Run the current application locally.
- [ ] Run the existing test suite.
- [ ] Browse every page and document all workflows.
- [ ] Record every route, schema, and authentication behaviour.
- [ ] Capture screenshots of existing screens.
- [ ] Identify security, deployment, and data-persistence risks.

**Deliverable:** Verified architecture document, screen inventory, route/API inventory, and risk list.

### Phase 1 — Mobile UX and design system
- [ ] Define navigation and screen map.
- [ ] Establish typography, spacing, colours, icons, and reusable components.
- [ ] Design authentication screens.
- [ ] Design dashboard and each verified feature screen.
- [ ] Define loading, empty, offline, and error states.
- [ ] Review mobile designs against the existing website.

**Deliverable:** Approved mobile screen designs and component system.

### Phase 2 — Android foundation
- [ ] Create Expo TypeScript app.
- [ ] Configure Android application ID, name, icon, and splash screen.
- [ ] Configure navigation and theme.
- [ ] Add environment configuration.
- [ ] Add API client and error handling.
- [ ] Add secure session persistence.
- [ ] Configure development builds.

**Deliverable:** Runnable Android development app with navigation and API foundation.

### Phase 3 — Feature implementation
Implement features in the order established by the audit:
- [ ] Authentication and onboarding.
- [ ] Patient dashboard.
- [ ] Rehabilitation workflows.
- [ ] Progress/history.
- [ ] Profile/settings.
- [ ] Other verified web features.
- [ ] Offline and network failure behaviour where required.

**Deliverable:** Feature-complete Android beta.

### Phase 4 — Backend integration and hardening
- [ ] Add or refine JSON API endpoints if needed.
- [ ] Verify authorization and patient data isolation.
- [ ] Verify validation and error contracts.
- [ ] Verify production HTTPS and database persistence.
- [ ] Add API integration tests.
- [ ] Verify session expiry and logout.

**Deliverable:** Secure integrated beta.

### Phase 5 — Quality assurance
- [ ] Unit tests for logic and API services.
- [ ] Component and navigation tests.
- [ ] Backend regression tests.
- [ ] Test on a physical Android device.
- [ ] Test small and large screens.
- [ ] Test slow, unstable, and disconnected networks.
- [ ] Test app background/foreground transitions.
- [ ] Test accessibility and font scaling.
- [ ] Check logs for sensitive data.
- [ ] Obtain clinical/product review of patient-facing content.

**Deliverable:** Release candidate and QA report.

### Phase 6 — Release
- [ ] Configure production environment.
- [ ] Configure Android app signing securely.
- [ ] Generate installable APK for controlled testing.
- [ ] Generate AAB if Play Store distribution is planned.
- [ ] Test the signed build.
- [ ] Document versioning, release, rollback, and support process.

**Deliverable:** Signed Android build and release documentation.

---

## 10. Definition of done

The project is not complete merely because the app opens.

A release candidate is acceptable when:
- All existing, agreed web features have an equivalent mobile workflow or a documented reason for exclusion.
- Existing patient data remains accessible through the approved backend.
- Authentication and authorization work correctly.
- A patient cannot access another patient's data by changing IDs or requests.
- The app handles loading, empty, invalid, offline, and server-error states.
- No production secrets or sensitive health information are exposed in source control or logs.
- Tests pass and no known release-blocking defects remain.
- The app has been tested on a physical Android device.
- The signed APK/AAB installs and communicates with the production backend over HTTPS.
- Clinical content and workflows have received the required review.

---

## 11. Risks and open questions

These must be answered during the audit rather than assumed.

| Question / risk | Why it matters |
|---|---|
| Does the backend expose JSON APIs? | Determines whether an API layer must be added |
| How is authentication implemented? | Determines secure mobile session design |
| Is the SQLite database stored on a persistent Render disk? | Avoids data loss on deployment/restart |
| Are sessions stored server-side or in cookies? | Impacts mobile authentication |
| What exact features exist in the web UI? | Prevents missing functionality |
| Are there video/audio or timer workflows? | May need native lifecycle handling |
| Is patient data real or demo-only? | Determines privacy, consent, and release requirements |
| Who approves clinical content? | Prevents unsafe changes to rehabilitation guidance |
| Is offline access required? | Affects local storage and data synchronization |
| Is Play Store release intended? | Affects signing, privacy disclosures, and release preparation |

---

## 12. Working rules for this project

1. Audit before rewriting.
2. Preserve existing behaviour unless a change is explicitly approved.
3. Keep backend and mobile responsibilities separate.
4. Make small, testable changes and commit them frequently.
5. Never invent API contracts, database fields, or clinical rules.
6. Do not use real patient records for development screenshots or test fixtures.
7. Use synthetic test patients and data.
8. Keep secrets in local environment configuration or a proper secrets manager.
9. Document architecture and decisions as they are confirmed.
10. Update this plan whenever scope, architecture, or implementation status changes.

### Suggested Git commit convention

```text
docs: add Android migration plan
chore: initialize Expo Android app
feat: add mobile authentication screens
feat: integrate patient dashboard API
test: add patient data isolation tests
fix: handle expired authentication sessions
```

---

## 13. Immediate next actions

The next working session should complete **Phase 0** before scaffolding the mobile app.

1. Clone the existing repository.
2. Inspect the full source tree, especially `public/`, `server.py`, `db.py`, and `tests/`.
3. Run the existing app and tests locally.
4. Create `docs/PROJECT_AUDIT.md` containing verified pages, workflows, routes, database tables, and risks.
5. Decide whether the existing backend needs a mobile API layer.
6. Only then initialize the Expo application.

### Local setup — existing web application

The repository README currently documents:

```bash
git clone https://github.com/abishekksp14/breathewell.git
cd breathewell
python3 server.py
```

Then open `http://127.0.0.1:8080`.

Run the existing tests:

```bash
python3 -m unittest discover -s tests -v
```

Confirm the actual setup instructions against `QUICKSTART.md` and `DEPLOYMENT.md` before relying on them.

---

## 14. Reference links

- [GitHub repository](https://github.com/abishekksp14/breathewell)
- [Live BreatheWell website](https://breathewell.onrender.com/)
- [Expo documentation](https://docs.expo.dev/)
- [React Native documentation](https://reactnative.dev/docs/getting-started)
- [Expo EAS Build](https://docs.expo.dev/build/introduction/)

---

**Document status:** Initial planning brief. Repository facts in Section 2 are based on the public repository landing page and README. Detailed feature, API, schema, security, and deployment descriptions remain subject to source-code verification.


---

## 15. Additional source-code findings (repository inspection)

The following details were confirmed by inspecting `server.py`, `db.py`, `QUICKSTART.md`, and `DEPLOYMENT.md` on the public `main` branch.

### 15.1 Existing API routes

The backend already exposes JSON endpoints suitable as a starting point for a native client. These are existing routes, not proposed route names.

| Method | Path | Purpose / access |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/me` | Authenticated patient profile |
| GET | `/api/dashboard` | Authenticated dashboard summary |
| GET | `/api/checkins` | Authenticated check-in history |
| GET | `/api/exercises` | Authenticated exercise logs |
| GET | `/api/progress/export` | Authenticated CSV export |
| POST | `/api/auth/register` | Patient registration |
| POST | `/api/auth/login` | Patient login |
| POST | `/api/auth/demo` | Demo patient login |
| POST | `/api/auth/logout` | Session logout |
| POST | `/api/checkins` | Create authenticated patient check-in |
| POST | `/api/exercises` | Create authenticated exercise log |
| POST | `/api/education/complete` | Mark education module complete |
| POST | `/api/physio/messages` | Send authenticated message to physiotherapist |
| PUT | `/api/profile` | Update authenticated patient profile |

The server reads bearer tokens from the `Authorization: Bearer <token>` header. Protected routes resolve the token to a patient before accessing patient-specific data. The mobile app should use this existing contract initially, then improve/version it only through deliberate backend changes.

### 15.2 Existing database tables

The schema in `db.py` defines these tables:

| Table | Known purpose |
|---|---|
| `patients` | Patient identity, password hash, demographics, diagnosis, language, reminders, accessibility preferences, consent, weekly goal |
| `sessions` | Bearer session token, patient ID, creation timestamp |
| `checkins` | Daily breathing status, Borg score, fatigue, cough/sputum, readiness, notes, timestamp |
| `exercise_logs` | Exercise category/ID/title, duration, sets, reps, post-exercise Borg score, feeling, status, completion date |
| `education_progress` | Patient-specific education module completion |
| `physio_messages` | Patient-to-physiotherapist messages, urgency, subject, body, reply, status, timestamp |

The schema uses foreign keys to associate patient records with a patient and cascade-delete dependent records when a patient is deleted.

### 15.3 Authentication implementation observed

- Login and registration return a patient object and a token.
- Authenticated requests use a bearer token.
- The database stores sessions in a `sessions` table.
- Password hashing uses PBKDF2-HMAC-SHA256 with a per-password salt and 120,000 iterations in the inspected code.
- The demo patient is seeded by the database initialization code.

This is a useful starting point, but the full authentication lifecycle still needs review: token generation entropy, expiry, revocation, transport, password policy, brute-force protection, and whether sensitive fields are ever returned in patient responses.

### 15.4 Critical deployment/data persistence warning

The repository's own `DEPLOYMENT.md` and `QUICKSTART.md` state that the current free Render deployment uses temporary/ephemeral storage and that the SQLite data can reset when the service restarts or redeploys. Demo data is re-seeded on startup.

**This must be resolved before real patient use.** A mobile client does not make the current deployment suitable for production clinical records. Before production, choose and test persistent storage (for example, a properly configured persistent disk or managed database), backup/restore, migration, access control, and recovery procedures. Do not assume existing patient records will persist on the current free deployment.

### 15.5 Architecture impact

Because the backend already has JSON routes and bearer-token authentication, the first mobile integration can likely call the existing API rather than requiring a full backend rewrite.

Recommended initial flow:

```text
BreatheWell Android (React Native / Expo)
       |
       | HTTPS + JSON
       | Authorization: Bearer <session-token>
       v
Existing Python HTTP API (server.py)
       |
       v
SQLite database (db.py)
```

Before implementation, verify the actual deployed server version and the precise JSON schemas for every endpoint. Add automated API contract tests before making mobile-specific changes.

### 15.6 Updated Phase 0 checklist

- [ ] Document all routes listed above with exact request/response schemas.
- [ ] Inspect the full `patients` response to ensure password hashes and internal fields are never exposed.
- [ ] Inspect token generation, expiry, logout, and session cleanup.
- [ ] Verify all patient-owned reads/writes enforce patient scoping.
- [ ] Review the `physio_messages` workflow and whether clinician replies are supported in the current product.
- [ ] Review check-in and exercise validation, including Borg score ranges and units.
- [ ] Confirm production database persistence before using real patient information.
- [ ] Confirm whether `/api/progress/export` should be downloaded/shared from the Android app and how the file should be handled securely.

**Updated status:** The repository already contains a usable JSON API surface. The biggest immediate architecture concern is not the lack of APIs; it is verifying API security and resolving the documented ephemeral database persistence of the current Render deployment.
