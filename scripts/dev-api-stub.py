#!/usr/bin/env python3
"""Local stub of the SAIF1 read API, for frontend dev without the real
backend running.

Serves every file found under src/fixtures/*.json
(loaded by content, not filename) through four contract routes only:
/health, /seasons, /seasons/{year}/sessions and /sessions/{year}/{round}/{type}.
It does not serve compare, track-map, standings, classification or
ingest-status, so those pages need the real backend.

KNOWN BROKEN: it loads every *.json under src/fixtures/, and the track-map and
conditions captures there have no "session" key, so it currently exits with a
TypeError at startup. Fixing it is a code change, not done here.

Run: python scripts/dev-api-stub.py (serves on 127.0.0.1:8000, matching
.env's default VITE_API_URL). Not a substitute for the real backend --
only knows the sessions actually present under src/fixtures/.
"""
import http.server
import json
import re
from pathlib import Path

FIXTURES_DIR = Path(__file__).resolve().parent.parent / "src" / "fixtures"

# Keyed by (year, round_number, session_type) -> full session dict.
SESSIONS: dict[tuple[int, int, str], dict] = {}
for path in sorted(FIXTURES_DIR.glob("*.json")):
    data = json.loads(path.read_text(encoding="utf-8"))
    s = data["session"]
    key = (s["year"], s["round_number"], s["session_type"])
    SESSIONS[key] = data
    print(f"loaded {path.name}: {s['year']} R{s['round_number']} {s['session_type']} -- {s['event_name']}")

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
            return self._json(200, {"status": "ok", "sessions": len(SESSIONS)})
        if path == "/seasons":
            years = sorted({k[0] for k in SESSIONS})
            return self._json(200, {"seasons": years})
        m = re.fullmatch(r"/seasons/(\d+)/sessions", path)
        if m:
            year = int(m.group(1))
            entries = [v for k, v in SESSIONS.items() if k[0] == year]
            if not entries:
                return self._json(404, {"detail": f"No persisted sessions for season {year}"})
            entries.sort(key=lambda d: (d["session"]["round_number"], d["session"]["session_type"]))
            sessions_out = []
            for d in entries:
                s = d["session"]
                winner_row = next((x for x in d["drivers"] if x["finish_position"] == 1), None)
                laps_completed = [
                    x["laps_completed"] for x in d["drivers"] if x.get("laps_completed") is not None
                ]
                sessions_out.append(
                    {
                        "year": s["year"],
                        "round_number": s["round_number"],
                        "event_name": s["event_name"],
                        "session_type": s["session_type"],
                        "event_date": s["event_date"],
                        "session_date": s["session_date"],
                        "location": s["location"],
                        "country": s["country"],
                        "schema_version": d["schema_version"],
                        "winner": (
                            {"driver": winner_row["driver"], "full_name": winner_row["full_name"]}
                            if winner_row
                            else None
                        ),
                        "session_lap_count": max(laps_completed) if laps_completed else None,
                    }
                )
            return self._json(200, {"year": year, "sessions": sessions_out})
        m = re.fullmatch(r"/sessions/(\d+)/(\d+)/(R|S)", path)
        if m:
            year, round_number, session_type = int(m.group(1)), int(m.group(2)), m.group(3)
            data = SESSIONS.get((year, round_number, session_type))
            if data:
                return self._json(200, data)
            return self._json(
                404,
                {"detail": f"No persisted session {year} round {round_number} {session_type}"},
            )
        self._json(404, {"detail": "not found"})

    def log_message(self, format, *args):
        pass  # quiet


if __name__ == "__main__":
    server = http.server.HTTPServer(("127.0.0.1", 8000), Handler)
    print(f"dev-api-stub listening on http://127.0.0.1:8000 ({len(SESSIONS)} sessions loaded)")
    server.serve_forever()
