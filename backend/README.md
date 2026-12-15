# BreatheWell — COPD Pulmonary Telerehabilitation Web Application

A full-stack clinical web application for home-based COPD pulmonary telerehabilitation (**Breathe better. Move better. Live better.**).

## Running the Application

No external packages are required — the backend runs on Python 3 standard library (`http.server` + `sqlite3`).

```bash
cd /Users/abizek/.gemini/antigravity/scratch/breathewell
python3 server.py
```

Open **http://127.0.0.1:8080** in your browser.

- **1-Click Demo Patient**: Click **Demo Sign In** (or log in with `ravi.kumar@breathewell.demo` / `breathewell`) to inspect pre-seeded rehabilitation data.
- **Create New Patient**: Click **Get Started** to register a new patient profile.

## Running Tests

```bash
python3 -m unittest discover -s tests -v
```
