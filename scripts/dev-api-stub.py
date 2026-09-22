#!/usr/bin/env python3
"""Local stub of the SAIF1 read API, for frontend dev without the real
backend running.

Serves the ONE real fixture (src/fixtures/sample-session.json, 2024 Bahrain
GP round 1) through the exact four contract routes, so pages can be
checked against real data shapes and the real error format. Only knows
this one session: /seasons returns [2024], /seasons/2024/sessions returns
one entry, everything else 404s exactly as the real API would.

Run: python scripts/dev-api-stub.py (serves on 127.0.0.1:8000, matching
.env's default VITE_API_URL). Not a substitute for the real backend or
for testing against more than this one session -- see the data-layer
report for what a single-fixture stub can't exercise (multi-season
listing, sprints, DNS entries, 20+ drivers with edge-case data).
"""
import http.server
import json
import re
from pathlib import Path

FIXTURE = json.loads(
    Path(__file__).resolve().parent.parent.joinpath("src/fixtures/sample-session.json").read_text(
        encoding="utf-8"
    )
)
SESSION_META = FIXTURE["session"]

ALLOWED_ORIGINS = {"http://localhost:5173", "http://127.0.0.1:5173"}


class Handler(http.server.BaseHTTPRequestHandler):
    def _cors(self):
        origin = self.headers.get("Origin")
        if origin in ALLOWED_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)

    def _json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self._cors()
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.send_header("Access-Control-Allow-Methods", "GET")
        self.end_headers()

    def do_GET(self):
        path = self.path
        if path == "/health":
            return self._json(200, {"status": "ok", "sessions": 1})
        if path == "/seasons":
            return self._json(200, {"seasons": [SESSION_META["year"]]})
        m = re.fullmatch(r"/seasons/(\d+)/sessions", path)
        if m:
            year = int(m.group(1))
            if year != SESSION_META["year"]:
                return self._json(404, {"detail": f"No persisted sessions for season {year}"})
            winner_row = next(
                (d for d in FIXTURE["drivers"] if d["finish_position"] == 1), None
            )
            return self._json(
                200,
                {
                    "year": year,
                    "sessions": [
                        {
                            "year": year,
                            "round_number": SESSION_META["round_number"],
                            "event_name": SESSION_META["event_name"],
                            "session_type": SESSION_META["session_type"],
                            "event_date": SESSION_META["event_date"],
                            "session_date": SESSION_META["session_date"],
                            "location": SESSION_META["location"],
                            "country": SESSION_META["country"],
                            "schema_version": FIXTURE["schema_version"],
                            "winner": (
                                {
                                    "driver": winner_row["driver"],
                                    "full_name": winner_row["full_name"],
                                }
                                if winner_row
                                else None
                            ),
                        }
                    ],
                },
            )
        m = re.fullmatch(r"/sessions/(\d+)/(\d+)/(R|S)", path)
        if m:
            year, round_number, session_type = int(m.group(1)), int(m.group(2)), m.group(3)
            if (
                year == SESSION_META["year"]
                and round_number == SESSION_META["round_number"]
                and session_type == SESSION_META["session_type"]
            ):
                return self._json(200, FIXTURE)
            return self._json(
                404,
                {"detail": f"No persisted session {year} round {round_number} {session_type}"},
            )
        self._json(404, {"detail": "not found"})

    def log_message(self, format, *args):
        pass  # quiet


if __name__ == "__main__":
    server = http.server.HTTPServer(("127.0.0.1", 8000), Handler)
    print("dev-api-stub listening on http://127.0.0.1:8000")
    server.serve_forever()
