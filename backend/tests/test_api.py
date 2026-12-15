"""Integration tests for BreatheWell backend API and SQLite persistence."""

from __future__ import annotations

import json
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from server import create_server  # noqa: E402


class BreatheWellAPITest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.tmp_dir = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        cls.db_path = Path(cls.tmp_dir.name) / "test_breathewell.db"
        cls.server = create_server(host="127.0.0.1", port=0, db_path=cls.db_path)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.shutdown()
        cls.server.server_close()
        cls.tmp_dir.cleanup()

    def request(
        self,
        method: str,
        path: str,
        body: dict | None = None,
        token: str | None = None,
    ) -> tuple[int, dict | str]:
        url = f"http://127.0.0.1:{self.port}{path}"
        headers = {}
        data = None
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
        if token:
            headers["Authorization"] = f"Bearer {token}"
        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req) as resp:
                raw = resp.read().decode("utf-8")
                ctype = resp.headers.get("Content-Type", "")
                return resp.status, (json.loads(raw) if "application/json" in ctype else raw)
        except urllib.error.HTTPError as err:
            raw = err.read().decode("utf-8")
            return err.code, json.loads(raw)

    def test_static_pages_and_health(self) -> None:
        status, health = self.request("GET", "/api/health")
        self.assertEqual(status, 200)
        self.assertEqual(health["status"], "ok")

        status_html, html = self.request("GET", "/")
        self.assertEqual(status_html, 200)
        self.assertIn("BreatheWell", html)

        status_css, css = self.request("GET", "/css/styles.css")
        self.assertEqual(status_css, 200)
        self.assertIn("--teal-700", css)

    def test_demo_login_and_seeded_dashboard(self) -> None:
        status, data = self.request("POST", "/api/auth/demo", {})
        self.assertEqual(status, 200)
        token = data["token"]
        self.assertEqual(data["patient"]["name"], "Ravi Kumar")

        d_status, dash = self.request("GET", "/api/dashboard", token=token)
        self.assertEqual(d_status, 200)
        self.assertEqual(dash["weekly_sessions"], 3)
        self.assertEqual(dash["weekly_goal"], 5)
        self.assertGreaterEqual(len(dash["checkins"]), 3)

    def test_register_checkin_exercise_profile_and_physio(self) -> None:
        # 1. Register new patient
        reg_status, reg = self.request(
            "POST",
            "/api/auth/register",
            {
                "name": "Ananya Iyer",
                "email": "ananya@example.com",
                "password": "pin1234",
                "age": 58,
                "height_cm": 160,
                "weight_kg": 60,
                "diagnosis": "COPD",
                "preferred_language": "ta",
                "consent_accepted": True,
            },
        )
        self.assertEqual(reg_status, 201)
        token = reg["token"]
        self.assertEqual(reg["patient"]["preferred_language"], "ta")
        self.assertEqual(reg["patient"]["bmi"], 23.4)

        # 2. Submit Daily Check-in
        chk_status, chk = self.request(
            "POST",
            "/api/checkins",
            {
                "breathing_status": "usual",
                "borg_score": 3,
                "fatigue": "mild",
                "cough_sputum": ["No significant change"],
                "ready_to_exercise": "yes",
                "notes": "Feeling steady today",
            },
            token=token,
        )
        self.assertEqual(chk_status, 201)
        self.assertEqual(chk["checkin"]["borg_score"], 3)

        # 3. Log Exercise
        ex_status, ex = self.request(
            "POST",
            "/api/exercises",
            {
                "category": "breathing",
                "exercise_id": "pursed_lip",
                "exercise_title": "Pursed-Lip Breathing",
                "duration_seconds": 180,
                "sets_completed": 1,
                "reps_completed": 0,
                "borg_post": 2,
                "feeling": "comfortable",
                "status": "completed",
            },
            token=token,
        )
        self.assertEqual(ex_status, 201)
        self.assertEqual(ex["log"]["exercise_id"], "pursed_lip")

        # 4. Update Profile & Accessibility
        prof_status, prof = self.request(
            "PUT",
            "/api/profile",
            {"font_scale": "large", "preferred_language": "en", "weekly_goal": 6},
            token=token,
        )
        self.assertEqual(prof_status, 200)
        self.assertEqual(prof["patient"]["font_scale"], "large")
        self.assertEqual(prof["patient"]["weekly_goal"], 6)

        # 5. Education module & Physio message & CSV export
        edu_status, edu = self.request(
            "POST",
            "/api/education/complete",
            {"module_id": "understanding_copd"},
            token=token,
        )
        self.assertEqual(edu_status, 200)
        self.assertIn("understanding_copd", edu["completed_education"])

        msg_status, msg = self.request(
            "POST",
            "/api/physio/messages",
            {"subject": "Walking duration", "urgency": "routine", "message": "Can I increase to 8 min?"},
            token=token,
        )
        self.assertEqual(msg_status, 201)
        self.assertIn("Physiotherapy Care Team", msg["message"]["reply"])

        csv_status, csv_text = self.request("GET", "/api/progress/export", token=token)
        self.assertEqual(csv_status, 200)
        self.assertIn("Pursed-Lip Breathing", csv_text)

        # 6. Logout invalidates token
        out_status, _ = self.request("POST", "/api/auth/logout", {}, token=token)
        self.assertEqual(out_status, 200)
        me_status, _ = self.request("GET", "/api/me", token=token)
        self.assertEqual(me_status, 401)

    def _register(self, email: str) -> str:
        status, reg = self.request(
            "POST", "/api/auth/register",
            {"name": "Test Patient", "email": email, "password": "pin1234", "consent_accepted": True},
        )
        self.assertEqual(status, 201)
        return reg["token"]

    def test_protected_routes_require_auth(self) -> None:
        for method, path in [
            ("GET", "/api/me"), ("GET", "/api/dashboard"), ("GET", "/api/checkins"),
            ("GET", "/api/exercises"), ("GET", "/api/progress/export"),
            ("POST", "/api/checkins"), ("POST", "/api/exercises"),
            ("POST", "/api/education/complete"), ("POST", "/api/physio/messages"),
            ("PUT", "/api/profile"),
        ]:
            status, _ = self.request(method, path, {} if method != "GET" else None)
            self.assertEqual(status, 401, f"{method} {path}")

    def test_cross_patient_isolation(self) -> None:
        a = self._register("iso-a@example.com")
        b = self._register("iso-b@example.com")
        self.request("POST", "/api/checkins", {
            "breathing_status": "usual", "borg_score": 2, "fatigue": "none",
            "ready_to_exercise": "yes", "notes": "A-private-note"}, token=a)
        _, b_checkins = self.request("GET", "/api/checkins", token=b)
        self.assertEqual(b_checkins["checkins"], [])
        _, b_dash = self.request("GET", "/api/dashboard", token=b)
        self.assertNotIn("A-private-note", json.dumps(b_dash))

    def test_invalid_input_returns_400_not_500(self) -> None:
        token = self._register("invalid@example.com")
        bad = [
            ("/api/checkins", {"breathing_status": "usual", "borg_score": 99, "fatigue": "none", "ready_to_exercise": "yes"}),
            ("/api/checkins", {"breathing_status": "usual", "borg_score": [1], "fatigue": "none", "ready_to_exercise": "yes"}),
            ("/api/checkins", {"breathing_status": "usual", "borg_score": 3, "fatigue": "none", "ready_to_exercise": "yes", "checkin_date": "not-a-date"}),
            ("/api/exercises", {"category": "nope", "exercise_id": "x", "exercise_title": "x"}),
        ]
        for path, body in bad:
            status, _ = self.request("POST", path, body, token=token)
            self.assertEqual(status, 400, body)
        status, _ = self.request("PUT", "/api/profile", {"age": [1]}, token=token)
        self.assertEqual(status, 400)

    def test_login_failure_is_401_and_rate_limited(self) -> None:
        self._register("throttle@example.com")
        for _ in range(5):
            status, _ = self.request("POST", "/api/auth/login", {"email": "throttle@example.com", "password": "wrong"})
            self.assertEqual(status, 401)
        status, _ = self.request("POST", "/api/auth/login", {"email": "throttle@example.com", "password": "pin1234"})
        self.assertEqual(status, 429)

    def test_expired_session_rejected(self) -> None:
        token = self._register("expiry@example.com")
        with self.server.db.connect() as conn:
            conn.execute("UPDATE sessions SET created_at = '2000-01-01T00:00:00+00:00' WHERE token = ?", (token,))
        status, _ = self.request("GET", "/api/me", token=token)
        self.assertEqual(status, 401)


if __name__ == "__main__":
    unittest.main(verbosity=2)
