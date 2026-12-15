"""BreatheWell COPD Pulmonary Telerehabilitation HTTP server & REST API."""

from __future__ import annotations

import csv
import io
import json
import mimetypes
import os
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Optional
from urllib.parse import urlparse

from db import AuthError, Database, RateLimitError

MAX_BODY_BYTES = 1_000_000
PUBLIC_DIR = Path(__file__).resolve().parent / "public"


class BreatheWellHandler(BaseHTTPRequestHandler):
    server_version = "BreatheWell/1.0"

    @property
    def db(self) -> Database:
        return self.server.db  # type: ignore[attr-defined]

    def log_message(self, fmt: str, *args: Any) -> None:
        # Clean concise server logs
        print(f"[BreatheWell] {self.address_string()} - {fmt % args}")

    def _send_json(self, status: int, payload: Any) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _send_csv(self, filename: str, content: str) -> None:
        body = content.encode("utf-8")
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "text/csv; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Disposition", f'attachment; filename="{filename}"')
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self) -> dict[str, Any]:
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError as exc:
            raise ValueError("Invalid Content-Length.") from exc
        if length <= 0:
            return {}
        if length > MAX_BODY_BYTES:
            raise ValueError("Request body too large.")
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw.decode("utf-8"))
        except json.JSONDecodeError as exc:
            raise ValueError("Invalid JSON request body.") from exc
        if not isinstance(data, dict):
            raise ValueError("JSON body must be an object.")
        return data

    def _send_error_for(self, exc: Exception) -> None:
        if isinstance(exc, AuthError):
            self._send_json(HTTPStatus.UNAUTHORIZED, {"error": str(exc)})
        elif isinstance(exc, RateLimitError):
            self._send_json(HTTPStatus.TOO_MANY_REQUESTS, {"error": str(exc)})
        elif isinstance(exc, PermissionError):
            self._send_json(HTTPStatus.FORBIDDEN, {"error": str(exc)})
        elif isinstance(exc, (ValueError, TypeError, AttributeError)):
            # Bad client input (e.g. wrong JSON types); never leak internals.
            msg = str(exc) if isinstance(exc, ValueError) else "Invalid request data."
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": msg})
        else:
            print(f"[BreatheWell] internal error: {exc!r}")
            self._send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": "Internal server error."})

    def _get_token(self) -> Optional[str]:
        auth = self.headers.get("Authorization") or ""
        if auth.startswith("Bearer "):
            return auth[7:].strip()
        return None

    def _require_patient(self) -> Optional[dict[str, Any]]:
        patient = self.db.get_patient_by_token(self._get_token())
        if not patient:
            self._send_json(HTTPStatus.UNAUTHORIZED, {"error": "Authentication required."})
            return None
        return patient

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/health":
            self._send_json(HTTPStatus.OK, {"status": "ok", "service": "BreatheWell API"})
            return

        if path == "/api/me":
            patient = self._require_patient()
            if patient:
                self._send_json(HTTPStatus.OK, {"patient": patient})
            return

        if path == "/api/dashboard":
            patient = self._require_patient()
            if patient:
                self._send_json(HTTPStatus.OK, self.db.get_dashboard_summary(patient))
            return

        if path == "/api/checkins":
            patient = self._require_patient()
            if patient:
                self._send_json(HTTPStatus.OK, {"checkins": self.db.list_checkins(patient["id"])})
            return

        if path == "/api/exercises":
            patient = self._require_patient()
            if patient:
                self._send_json(HTTPStatus.OK, {"logs": self.db.list_exercise_logs(patient["id"])})
            return

        if path == "/api/progress/export":
            patient = self._require_patient()
            if patient:
                summary = self.db.get_dashboard_summary(patient)
                buf = io.StringIO()
                writer = csv.writer(buf)
                writer.writerow(["Type", "Date", "Title/Status", "Borg Score", "Duration (min)", "Feeling/Readiness", "Notes/Details"])
                for c in summary["checkins"]:
                    writer.writerow([
                        "Check-in",
                        c["checkin_date"],
                        c["breathing_status"],
                        c["borg_score"],
                        "",
                        c["ready_to_exercise"],
                        f"Fatigue: {c['fatigue']}; Cough: {', '.join(c['cough_sputum'])}; {c['notes']}",
                    ])
                for l in summary["exercise_logs"]:
                    writer.writerow([
                        "Exercise",
                        l["completed_date"],
                        l["exercise_title"],
                        l["borg_post"] if l["borg_post"] is not None else "",
                        round(l["duration_seconds"] / 60, 1),
                        l["feeling"],
                        f"Category: {l['category']}; Sets: {l['sets_completed']}; Reps: {l['reps_completed']}; Status: {l['status']}",
                    ])
                self._send_csv("breathewell-progress-report.csv", buf.getvalue())
            return

        # Static file serving with SPA fallback
        self._serve_static(path)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        try:
            if path == "/api/auth/register":
                body = self._read_json_body()
                patient, token = self.db.register_patient(body)
                self._send_json(HTTPStatus.CREATED, {"patient": patient, "token": token})
                return

            if path == "/api/auth/login":
                body = self._read_json_body()
                patient, token = self.db.login_patient(body.get("email", ""), body.get("password", ""))
                self._send_json(HTTPStatus.OK, {"patient": patient, "token": token})
                return

            if path == "/api/auth/demo":
                patient, token = self.db.login_demo()
                self._send_json(HTTPStatus.OK, {"patient": patient, "token": token})
                return

            if path == "/api/auth/logout":
                token = self._get_token()
                if token:
                    self.db.logout(token)
                self._send_json(HTTPStatus.OK, {"ok": True})
                return

            if path == "/api/checkins":
                patient = self._require_patient()
                if not patient:
                    return
                body = self._read_json_body()
                checkin = self.db.create_checkin(patient["id"], body)
                self._send_json(HTTPStatus.CREATED, {"checkin": checkin})
                return

            if path == "/api/exercises":
                patient = self._require_patient()
                if not patient:
                    return
                body = self._read_json_body()
                log = self.db.log_exercise(patient["id"], body)
                self._send_json(HTTPStatus.CREATED, {"log": log})
                return

            if path == "/api/education/complete":
                patient = self._require_patient()
                if not patient:
                    return
                body = self._read_json_body()
                completed = self.db.mark_education_completed(patient["id"], str(body.get("module_id") or ""))
                self._send_json(HTTPStatus.OK, {"completed_education": completed})
                return

            if path == "/api/physio/messages":
                patient = self._require_patient()
                if not patient:
                    return
                body = self._read_json_body()
                msg = self.db.create_physio_message(patient["id"], body)
                self._send_json(HTTPStatus.CREATED, {"message": msg})
                return

            self._send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint not found."})
        except Exception as exc:
            self._send_error_for(exc)

    def do_PUT(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/api/profile":
            patient = self._require_patient()
            if not patient:
                return
            try:
                body = self._read_json_body()
                updated = self.db.update_profile(patient["id"], body)
                self._send_json(HTTPStatus.OK, {"patient": updated})
            except Exception as exc:
                self._send_error_for(exc)
            return
        self._send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint not found."})

    def _serve_static(self, req_path: str) -> None:
        clean = req_path.lstrip("/") or "index.html"
        target = (PUBLIC_DIR / clean).resolve()
        if not target.is_relative_to(PUBLIC_DIR.resolve()) or not target.is_file():
            target = PUBLIC_DIR / "index.html"

        mime, _ = mimetypes.guess_type(str(target))
        data = target.read_bytes()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", f"{mime or 'application/octet-stream'}; charset=utf-8" if (mime or "").startswith("text/") or mime == "application/javascript" else (mime or "application/octet-stream"))
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


def create_server(host: str = "127.0.0.1", port: int = 8080, db_path: Optional[Path] = None) -> ThreadingHTTPServer:
    server = ThreadingHTTPServer((host, port), BreatheWellHandler)
    server.db = Database(db_path) if db_path else Database()  # type: ignore[attr-defined]
    return server


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8080"))
    host = os.environ.get("HOST", "127.0.0.1")
    srv = create_server(host=host, port=port)
    print(f"BreatheWell running at http://{host}:{port}")
    print(f"Environment: HOST={host}, PORT={port}")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down BreatheWell server.")
        srv.server_close()
