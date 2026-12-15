"""SQLite database layer and demo seeding for BreatheWell COPD Telerehabilitation."""

from __future__ import annotations

import hashlib
import hmac
import json
import os
import secrets
import sqlite3
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Optional

DEFAULT_DB_PATH = Path(__file__).resolve().parent / "data" / "breathewell.db"


SESSION_TTL_DAYS = int(os.environ.get("BREATHEWELL_SESSION_TTL_DAYS", "30"))
LOGIN_MAX_FAILURES = 5
LOGIN_WINDOW_SECONDS = 15 * 60


class AuthError(ValueError):
    """Invalid credentials (mapped to HTTP 401)."""


class RateLimitError(Exception):
    """Too many failed attempts (mapped to HTTP 429)."""


def demo_enabled() -> bool:
    return os.environ.get("BREATHEWELL_DISABLE_DEMO", "").lower() not in ("1", "true", "yes")


def parse_date(value: Any, default: str) -> str:
    """Return a valid YYYY-MM-DD string or raise ValueError."""
    if value is None or value == "":
        return default
    try:
        return datetime.strptime(str(value), "%Y-%m-%d").strftime("%Y-%m-%d")
    except ValueError as exc:
        raise ValueError("Dates must use YYYY-MM-DD format.") from exc


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def today_str() -> str:
    return datetime.now().strftime("%Y-%m-%d")


def hash_password(password: str, salt: Optional[str] = None) -> str:
    salt_val = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt_val.encode("utf-8"), 120_000
    ).hex()
    return f"{salt_val}${digest}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt_val, expected = stored.split("$", 1)
    except ValueError:
        return False
    candidate = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt_val.encode("utf-8"), 120_000
    ).hex()
    return hmac.compare_digest(candidate, expected)


class _Conn(sqlite3.Connection):
    """Connection whose `with` block also closes it (avoids leaked handles)."""

    def __exit__(self, *exc: Any) -> None:
        try:
            super().__exit__(*exc)
        finally:
            self.close()


class Database:
    def __init__(self, db_path: Path | str = DEFAULT_DB_PATH) -> None:
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._failures: dict[str, list[float]] = {}
        self.init_schema()
        self.seed_demo_patient()

    def connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.db_path), check_same_thread=False, factory=_Conn)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
        return conn

    def _check_throttle(self, key: str) -> None:
        now = time.time()
        recent = [t for t in self._failures.get(key, []) if now - t < LOGIN_WINDOW_SECONDS]
        self._failures[key] = recent
        if len(recent) >= LOGIN_MAX_FAILURES:
            raise RateLimitError("Too many failed attempts. Please try again later.")

    def _record_failure(self, key: str) -> None:
        self._failures.setdefault(key, []).append(time.time())

    def init_schema(self) -> None:
        with self.connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS patients (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    email TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    name TEXT NOT NULL,
                    age INTEGER NOT NULL DEFAULT 62,
                    height_cm REAL NOT NULL DEFAULT 168,
                    weight_kg REAL NOT NULL DEFAULT 68,
                    diagnosis TEXT NOT NULL DEFAULT 'COPD',
                    preferred_language TEXT NOT NULL DEFAULT 'en',
                    reminders_enabled INTEGER NOT NULL DEFAULT 1,
                    reminder_time TEXT NOT NULL DEFAULT '08:30',
                    font_scale TEXT NOT NULL DEFAULT 'standard',
                    audio_cues INTEGER NOT NULL DEFAULT 1,
                    consent_accepted INTEGER NOT NULL DEFAULT 1,
                    weekly_goal INTEGER NOT NULL DEFAULT 5,
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS sessions (
                    token TEXT PRIMARY KEY,
                    patient_id INTEGER NOT NULL,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS checkins (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    patient_id INTEGER NOT NULL,
                    checkin_date TEXT NOT NULL,
                    breathing_status TEXT NOT NULL,
                    borg_score INTEGER NOT NULL,
                    fatigue TEXT NOT NULL,
                    cough_sputum TEXT NOT NULL DEFAULT '[]',
                    ready_to_exercise TEXT NOT NULL,
                    notes TEXT NOT NULL DEFAULT '',
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS exercise_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    patient_id INTEGER NOT NULL,
                    category TEXT NOT NULL,
                    exercise_id TEXT NOT NULL,
                    exercise_title TEXT NOT NULL,
                    duration_seconds INTEGER NOT NULL DEFAULT 0,
                    sets_completed INTEGER NOT NULL DEFAULT 0,
                    reps_completed INTEGER NOT NULL DEFAULT 0,
                    borg_post INTEGER,
                    feeling TEXT NOT NULL DEFAULT 'comfortable',
                    status TEXT NOT NULL DEFAULT 'completed',
                    completed_date TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS education_progress (
                    patient_id INTEGER NOT NULL,
                    module_id TEXT NOT NULL,
                    completed_at TEXT NOT NULL,
                    PRIMARY KEY (patient_id, module_id),
                    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS physio_messages (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    patient_id INTEGER NOT NULL,
                    urgency TEXT NOT NULL DEFAULT 'routine',
                    subject TEXT NOT NULL,
                    message TEXT NOT NULL,
                    reply TEXT,
                    status TEXT NOT NULL DEFAULT 'sent',
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
                );
                """
            )

    def seed_demo_patient(self) -> None:
        demo_email = "ravi.kumar@breathewell.demo"
        with self.connect() as conn:
            existing = conn.execute(
                "SELECT id FROM patients WHERE email = ?", (demo_email,)
            ).fetchone()
            if existing:
                return

            now = utc_now_iso()
            cur = conn.execute(
                """
                INSERT INTO patients (
                    email, password_hash, name, age, height_cm, weight_kg,
                    diagnosis, preferred_language, reminders_enabled, reminder_time,
                    font_scale, audio_cues, consent_accepted, weekly_goal, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, '08:30', 'standard', 1, 1, 5, ?)
                """,
                (
                    demo_email,
                    hash_password("breathewell"),
                    "Ravi Kumar",
                    64,
                    170.0,
                    69.5,
                    "COPD (Moderate - GOLD II)",
                    "en",
                    now,
                ),
            )
            pid = cur.lastrowid

            # Compute 3 dates within the current week (Mon..today) so weekly progress shows 3 of 5 sessions
            today = datetime.now().date()
            monday = today - timedelta(days=today.weekday())
            if today == monday:
                ex_days = [monday, monday, monday]
                chk_days = [today - timedelta(days=2), today - timedelta(days=1), today - timedelta(days=1)]
            elif today == monday + timedelta(days=1):
                ex_days = [monday, monday, today]
                chk_days = [today - timedelta(days=2), today - timedelta(days=1), monday]
            else:
                ex_days = [monday, monday + timedelta(days=1), today - timedelta(days=1)]
                chk_days = [monday, monday + timedelta(days=1), today - timedelta(days=1)]

            ex_seed_dates = [d.strftime("%Y-%m-%d") for d in ex_days]
            chk_seed_dates = [d.strftime("%Y-%m-%d") for d in chk_days]

            checkins_seed = [
                (chk_seed_dates[0], "usual", 3, "mild", ["No significant change"], "yes", "Morning breathing felt steady."),
                (chk_seed_dates[1], "usual", 4, "mild", ["Mild morning cough"], "yes", "Took bronchodilator 20 min before walk."),
                (chk_seed_dates[2], "usual", 3, "none", ["No significant change"], "yes", "Slept well, ready for strength session."),
            ]
            for d_str, b_stat, borg, fat, cough, ready, notes in checkins_seed:
                conn.execute(
                    """
                    INSERT INTO checkins (
                        patient_id, checkin_date, breathing_status, borg_score,
                        fatigue, cough_sputum, ready_to_exercise, notes, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (pid, d_str, b_stat, borg, fat, json.dumps(cough), ready, notes, f"{d_str}T08:15:00+00:00"),
                )

            exercises_seed = [
                (ex_seed_dates[0], "breathing", "pursed_lip", "Pursed-Lip Breathing", 240, 1, 10, 2, "comfortable", "completed"),
                (ex_seed_dates[1], "airway_clearance", "acbt", "ACBT and Huff Cough", 420, 2, 0, 3, "comfortable", "completed"),
                (ex_seed_dates[2], "aerobic", "walking", "Guided Walking Session", 300, 1, 0, 4, "tired", "completed"),
            ]
            for d_str, cat, ex_id, title, dur, sets, reps, borg_p, feel, stat in exercises_seed:
                conn.execute(
                    """
                    INSERT INTO exercise_logs (
                        patient_id, category, exercise_id, exercise_title,
                        duration_seconds, sets_completed, reps_completed,
                        borg_post, feeling, status, completed_date, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (pid, cat, ex_id, title, dur, sets, reps, borg_p, feel, stat, d_str, f"{d_str}T09:10:00+00:00"),
                )

            conn.execute(
                "INSERT INTO education_progress (patient_id, module_id, completed_at) VALUES (?, ?, ?)",
                (pid, "understanding_copd", f"{ex_seed_dates[0]}T10:00:00+00:00"),
            )

            conn.execute(
                """
                INSERT INTO physio_messages (
                    patient_id, urgency, subject, message, reply, status, created_at
                ) VALUES (?, 'routine', ?, ?, ?, 'replied', ?)
                """,
                (
                    pid,
                    "Walking pace guidance",
                    "Should I aim for 5 minutes continuously or split into two 3-minute walks?",
                    "Dr. Meera Nair (Pulmonary PT): Start with 5 minutes at a comfortable pace where you can still speak short sentences (Borg 3-4). Great consistency this week!",
                    f"{ex_seed_dates[1]}T11:30:00+00:00",
                ),
            )

    @staticmethod
    def _serialize_patient(row: sqlite3.Row) -> dict[str, Any]:
        h_m = (row["height_cm"] or 170.0) / 100.0
        bmi = round((row["weight_kg"] or 0.0) / (h_m * h_m), 1) if h_m > 0 else None
        return {
            "id": row["id"],
            "email": row["email"],
            "name": row["name"],
            "age": row["age"],
            "height_cm": row["height_cm"],
            "weight_kg": row["weight_kg"],
            "bmi": bmi,
            "diagnosis": row["diagnosis"],
            "preferred_language": row["preferred_language"],
            "reminders_enabled": bool(row["reminders_enabled"]),
            "reminder_time": row["reminder_time"],
            "font_scale": row["font_scale"],
            "audio_cues": bool(row["audio_cues"]),
            "consent_accepted": bool(row["consent_accepted"]),
            "weekly_goal": row["weekly_goal"],
            "created_at": row["created_at"],
        }

    def register_patient(self, data: dict[str, Any]) -> tuple[dict[str, Any], str]:
        email = (data.get("email") or "").strip().lower()
        password = data.get("password") or ""
        name = (data.get("name") or "").strip()
        if not email or "@" not in email:
            raise ValueError("Please enter a valid email address.")
        if len(password) < 4:
            raise ValueError("Password or PIN must be at least 4 characters.")
        if not name:
            raise ValueError("Please enter your full name.")

        age = max(18, min(115, int(data.get("age") or 60)))
        height_cm = max(100.0, min(240.0, float(data.get("height_cm") or 168)))
        weight_kg = max(25.0, min(250.0, float(data.get("weight_kg") or 68)))
        diagnosis = (data.get("diagnosis") or "COPD").strip() or "COPD"
        lang = data.get("preferred_language") if data.get("preferred_language") in ("en", "ta") else "en"
        consent = 1 if data.get("consent_accepted", True) else 0
        if not consent:
            raise ValueError("Please review and accept the patient consent notice.")

        now = utc_now_iso()
        with self.connect() as conn:
            existing = conn.execute("SELECT id FROM patients WHERE email = ?", (email,)).fetchone()
            if existing:
                raise ValueError("An account with this email already exists. Please log in.")
            cur = conn.execute(
                """
                INSERT INTO patients (
                    email, password_hash, name, age, height_cm, weight_kg,
                    diagnosis, preferred_language, consent_accepted, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (email, hash_password(password), name, age, height_cm, weight_kg, diagnosis, lang, consent, now),
            )
            pid = cur.lastrowid
            token = secrets.token_urlsafe(32)
            conn.execute(
                "INSERT INTO sessions (token, patient_id, created_at) VALUES (?, ?, ?)",
                (token, pid, now),
            )
            row = conn.execute("SELECT * FROM patients WHERE id = ?", (pid,)).fetchone()
            return self._serialize_patient(row), token

    def login_patient(self, email: str, password: str) -> tuple[dict[str, Any], str]:
        email_clean = str(email or "").strip().lower()
        self._check_throttle(email_clean)
        with self.connect() as conn:
            row = conn.execute("SELECT * FROM patients WHERE email = ?", (email_clean,)).fetchone()
            if not row or not verify_password(str(password or ""), row["password_hash"]):
                self._record_failure(email_clean)
                raise AuthError("Invalid email or password.")
            self._failures.pop(email_clean, None)
            token = secrets.token_urlsafe(32)
            conn.execute(
                "INSERT INTO sessions (token, patient_id, created_at) VALUES (?, ?, ?)",
                (token, row["id"], utc_now_iso()),
            )
            return self._serialize_patient(row), token

    def login_demo(self) -> tuple[dict[str, Any], str]:
        if not demo_enabled():
            raise PermissionError("Demo access is disabled.")
        self.seed_demo_patient()
        with self.connect() as conn:
            row = conn.execute(
                "SELECT * FROM patients WHERE email = ?", ("ravi.kumar@breathewell.demo",)
            ).fetchone()
            token = secrets.token_urlsafe(32)
            conn.execute(
                "INSERT INTO sessions (token, patient_id, created_at) VALUES (?, ?, ?)",
                (token, row["id"], utc_now_iso()),
            )
            return self._serialize_patient(row), token

    def logout(self, token: str) -> None:
        with self.connect() as conn:
            conn.execute("DELETE FROM sessions WHERE token = ?", (token,))

    def get_patient_by_token(self, token: Optional[str]) -> Optional[dict[str, Any]]:
        if not token:
            return None
        with self.connect() as conn:
            row = conn.execute(
                """
                SELECT p.*, s.created_at AS session_created FROM patients p
                JOIN sessions s ON s.patient_id = p.id
                WHERE s.token = ?
                """,
                (token,),
            ).fetchone()
            if not row:
                return None
            try:
                created = datetime.fromisoformat(row["session_created"])
                if created.tzinfo is None:
                    created = created.replace(tzinfo=timezone.utc)
            except ValueError:
                created = None
            if created is None or datetime.now(timezone.utc) - created > timedelta(days=SESSION_TTL_DAYS):
                conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
                return None
            return self._serialize_patient(row)

    def update_profile(self, patient_id: int, data: dict[str, Any]) -> dict[str, Any]:
        allowed_fields = {
            "name": lambda v: str(v).strip(),
            "age": lambda v: max(18, min(115, int(v))),
            "height_cm": lambda v: max(100.0, min(240.0, float(v))),
            "weight_kg": lambda v: max(25.0, min(250.0, float(v))),
            "diagnosis": lambda v: str(v).strip() or "COPD",
            "preferred_language": lambda v: v if v in ("en", "ta") else "en",
            "reminders_enabled": lambda v: 1 if bool(v) else 0,
            "reminder_time": lambda v: str(v)[:5],
            "font_scale": lambda v: v if v in ("standard", "large", "xlarge") else "standard",
            "audio_cues": lambda v: 1 if bool(v) else 0,
            "consent_accepted": lambda v: 1 if bool(v) else 0,
            "weekly_goal": lambda v: max(1, min(7, int(v))),
        }
        updates = []
        params: list[Any] = []
        for key, caster in allowed_fields.items():
            if key in data and data[key] is not None:
                val = caster(data[key])
                if key == "name" and not val:
                    raise ValueError("Name cannot be empty.")
                updates.append(f"{key} = ?")
                params.append(val)

        if updates:
            params.append(patient_id)
            with self.connect() as conn:
                conn.execute(
                    f"UPDATE patients SET {', '.join(updates)} WHERE id = ?", params
                )
        with self.connect() as conn:
            row = conn.execute("SELECT * FROM patients WHERE id = ?", (patient_id,)).fetchone()
            return self._serialize_patient(row)

    def create_checkin(self, patient_id: int, data: dict[str, Any]) -> dict[str, Any]:
        breathing = data.get("breathing_status")
        if breathing not in ("usual", "worse", "severe"):
            raise ValueError("Invalid breathing status.")
        borg = int(data.get("borg_score", 0))
        if borg < 0 or borg > 10:
            raise ValueError("Borg score must be between 0 and 10.")
        fatigue = data.get("fatigue")
        if fatigue not in ("none", "mild", "moderate", "severe"):
            raise ValueError("Invalid fatigue level.")
        ready = data.get("ready_to_exercise")
        if ready not in ("yes", "modified", "no"):
            raise ValueError("Invalid exercise readiness selection.")
        cough = data.get("cough_sputum") or ["No significant change"]
        if not isinstance(cough, list):
            cough = [str(cough)]
        notes = str(data.get("notes") or "").strip()
        d_str = parse_date(data.get("checkin_date"), today_str())
        now = utc_now_iso()

        with self.connect() as conn:
            cur = conn.execute(
                """
                INSERT INTO checkins (
                    patient_id, checkin_date, breathing_status, borg_score,
                    fatigue, cough_sputum, ready_to_exercise, notes, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (patient_id, d_str, breathing, borg, fatigue, json.dumps(cough), ready, notes, now),
            )
            row = conn.execute("SELECT * FROM checkins WHERE id = ?", (cur.lastrowid,)).fetchone()
            return self._serialize_checkin(row)

    @staticmethod
    def _serialize_checkin(row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": row["id"],
            "patient_id": row["patient_id"],
            "checkin_date": row["checkin_date"],
            "breathing_status": row["breathing_status"],
            "borg_score": row["borg_score"],
            "fatigue": row["fatigue"],
            "cough_sputum": json.loads(row["cough_sputum"] or "[]"),
            "ready_to_exercise": row["ready_to_exercise"],
            "notes": row["notes"],
            "created_at": row["created_at"],
        }

    def list_checkins(self, patient_id: int, limit: int = 30) -> list[dict[str, Any]]:
        with self.connect() as conn:
            rows = conn.execute(
                "SELECT * FROM checkins WHERE patient_id = ? ORDER BY checkin_date DESC, id DESC LIMIT ?",
                (patient_id, limit),
            ).fetchall()
            return [self._serialize_checkin(r) for r in rows]

    def log_exercise(self, patient_id: int, data: dict[str, Any]) -> dict[str, Any]:
        category = data.get("category")
        if category not in ("breathing", "airway_clearance", "aerobic", "strength", "mobility"):
            raise ValueError("Invalid exercise category.")
        exercise_id = str(data.get("exercise_id") or "").strip()
        title = str(data.get("exercise_title") or "").strip()
        if not exercise_id or not title:
            raise ValueError("Exercise ID and title are required.")
        duration = max(0, int(data.get("duration_seconds") or 0))
        sets_c = max(0, int(data.get("sets_completed") or 0))
        reps_c = max(0, int(data.get("reps_completed") or 0))
        borg_post = data.get("borg_post")
        if borg_post is not None and borg_post != "":
            borg_post = max(0, min(10, int(borg_post)))
        else:
            borg_post = None
        feeling = data.get("feeling") or "comfortable"
        if feeling not in ("comfortable", "tired", "breathless", "stopped"):
            feeling = "comfortable"
        status = data.get("status") or "completed"
        if status not in ("completed", "stopped_early"):
            status = "completed"
        d_str = parse_date(data.get("completed_date"), today_str())
        now = utc_now_iso()

        with self.connect() as conn:
            cur = conn.execute(
                """
                INSERT INTO exercise_logs (
                    patient_id, category, exercise_id, exercise_title,
                    duration_seconds, sets_completed, reps_completed,
                    borg_post, feeling, status, completed_date, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (patient_id, category, exercise_id, title, duration, sets_c, reps_c, borg_post, feeling, status, d_str, now),
            )
            row = conn.execute("SELECT * FROM exercise_logs WHERE id = ?", (cur.lastrowid,)).fetchone()
            return dict(row)

    def list_exercise_logs(self, patient_id: int, limit: int = 50) -> list[dict[str, Any]]:
        with self.connect() as conn:
            rows = conn.execute(
                "SELECT * FROM exercise_logs WHERE patient_id = ? ORDER BY completed_date DESC, id DESC LIMIT ?",
                (patient_id, limit),
            ).fetchall()
            return [dict(r) for r in rows]

    def mark_education_completed(self, patient_id: int, module_id: str) -> list[str]:
        if not module_id:
            raise ValueError("Module ID is required.")
        with self.connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO education_progress (patient_id, module_id, completed_at)
                VALUES (?, ?, ?)
                """,
                (patient_id, module_id, utc_now_iso()),
            )
            rows = conn.execute(
                "SELECT module_id FROM education_progress WHERE patient_id = ?", (patient_id,)
            ).fetchall()
            return [r["module_id"] for r in rows]

    def create_physio_message(self, patient_id: int, data: dict[str, Any]) -> dict[str, Any]:
        subject = str(data.get("subject") or "").strip()
        message = str(data.get("message") or "").strip()
        urgency = data.get("urgency") if data.get("urgency") in ("routine", "urgent") else "routine"
        if not subject or not message:
            raise ValueError("Please provide both a subject and a message.")
        now = utc_now_iso()
        auto_reply = (
            "On-Call Respiratory Team: Urgent symptom alert received. If you are experiencing severe breathlessness at rest, chest pain, or confusion, please call emergency services immediately. A physiotherapist will contact you within 30 minutes."
            if urgency == "urgent"
            else "Physiotherapy Care Team: Your message has been logged to your rehabilitation chart. Expect a response within 1 business day."
        )
        with self.connect() as conn:
            cur = conn.execute(
                """
                INSERT INTO physio_messages (
                    patient_id, urgency, subject, message, reply, status, created_at
                ) VALUES (?, ?, ?, ?, ?, 'acknowledged', ?)
                """,
                (patient_id, urgency, subject, message, auto_reply, now),
            )
            row = conn.execute("SELECT * FROM physio_messages WHERE id = ?", (cur.lastrowid,)).fetchone()
            return dict(row)

    def get_dashboard_summary(self, patient: dict[str, Any]) -> dict[str, Any]:
        pid = patient["id"]
        today = datetime.now().date()
        monday = today - timedelta(days=today.weekday())
        sunday = monday + timedelta(days=6)
        monday_str = monday.strftime("%Y-%m-%d")
        sunday_str = sunday.strftime("%Y-%m-%d")
        today_iso = today.strftime("%Y-%m-%d")

        with self.connect() as conn:
            checkins = [
                self._serialize_checkin(r)
                for r in conn.execute(
                    "SELECT * FROM checkins WHERE patient_id = ? ORDER BY checkin_date DESC, id DESC LIMIT 30",
                    (pid,),
                ).fetchall()
            ]
            logs = [
                dict(r)
                for r in conn.execute(
                    "SELECT * FROM exercise_logs WHERE patient_id = ? ORDER BY completed_date DESC, id DESC LIMIT 60",
                    (pid,),
                ).fetchall()
            ]
            edu_rows = conn.execute(
                "SELECT module_id FROM education_progress WHERE patient_id = ?", (pid,)
            ).fetchall()
            messages = [
                dict(r)
                for r in conn.execute(
                    "SELECT * FROM physio_messages WHERE patient_id = ? ORDER BY id DESC LIMIT 20",
                    (pid,),
                ).fetchall()
            ]

        # Weekly sessions: distinct dates or completed sessions this week
        week_logs = [
            l for l in logs if monday_str <= l["completed_date"] <= sunday_str and l["status"] == "completed"
        ]
        # Count unique completed exercise days or total completed sessions capped nicely, let's count completed sessions this week
        week_sessions_count = len(week_logs)
        today_logs = [l for l in logs if l["completed_date"] == today_iso]
        today_checkin = next((c for c in checkins if c["checkin_date"] == today_iso), None)

        # Build Mon..Sun breakdown
        day_labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        weekly_bars = []
        for idx in range(7):
            d = (monday + timedelta(days=idx)).strftime("%Y-%m-%d")
            day_items = [l for l in week_logs if l["completed_date"] == d]
            weekly_bars.append(
                {
                    "day": day_labels[idx],
                    "date": d,
                    "sessions": len(day_items),
                    "minutes": round(sum(x["duration_seconds"] for x in day_items) / 60, 1),
                }
            )

        total_minutes = round(sum(l["duration_seconds"] for l in logs) / 60)
        avg_borg = (
            round(sum(c["borg_score"] for c in checkins) / len(checkins), 1)
            if checkins
            else None
        )

        # Consecutive check-in or exercise days
        active_dates = sorted(
            set([c["checkin_date"] for c in checkins] + [l["completed_date"] for l in logs]),
            reverse=True,
        )
        streak = 0
        cursor = today
        if today_iso not in active_dates and (today - timedelta(days=1)).strftime("%Y-%m-%d") in active_dates:
            cursor = today - timedelta(days=1)
        while cursor.strftime("%Y-%m-%d") in active_dates:
            streak += 1
            cursor -= timedelta(days=1)

        return {
            "patient": patient,
            "today": today_iso,
            "today_checkin": today_checkin,
            "today_exercises": today_logs,
            "weekly_sessions": week_sessions_count,
            "weekly_goal": patient.get("weekly_goal", 5),
            "total_minutes": total_minutes,
            "avg_borg": avg_borg,
            "streak_days": streak,
            "weekly_bars": weekly_bars,
            "checkins": checkins,
            "exercise_logs": logs,
            "completed_education": [r["module_id"] for r in edu_rows],
            "physio_messages": messages,
        }
