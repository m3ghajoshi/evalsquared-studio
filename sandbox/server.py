"""Tiny HTTP service that runs a skill's commands in a per-run folder.

POST   /runs/<id>/exec            {"command": "...", "timeout": 600} -> {code, stdout, stderr, timedOut}
PUT    /runs/<id>/files?path=...   body = bytes
GET    /runs/<id>/files?path=...   -> bytes
DELETE /runs/<id>                 removes the run folder

Every request needs the x-sandbox-token header. Only the worker should be able
to reach this service.
"""
import json
import os
import shutil
import subprocess
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(os.environ.get("WORK_ROOT", "/work")).resolve()
TOKEN = os.environ.get("SANDBOX_TOKEN", "")
MAX_OUT = 200_000


def run_dir(run_id: str) -> Path:
    safe = "".join(c for c in run_id if c.isalnum() or c in "-_")
    d = (ROOT / safe).resolve()
    d.mkdir(parents=True, exist_ok=True)
    return d


def inside(base: Path, rel: str) -> Path:
    p = (base / rel).resolve()
    if base not in p.parents and p != base:
        raise ValueError("path escapes the run folder")
    return p


class Handler(BaseHTTPRequestHandler):
    def _auth(self) -> bool:
        if not TOKEN or self.headers.get("x-sandbox-token") != TOKEN:
            self.send_error(401)
            return False
        return True

    def _route(self):
        u = urlparse(self.path)
        parts = [p for p in u.path.split("/") if p]
        return parts, parse_qs(u.query)

    def _json(self, code: int, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if not self._auth():
            return
        parts, _ = self._route()
        if len(parts) != 3 or parts[0] != "runs" or parts[2] != "exec":
            return self.send_error(404)
        req = json.loads(self.rfile.read(int(self.headers.get("content-length", 0))) or b"{}")
        cwd = run_dir(parts[1])
        try:
            p = subprocess.run(["bash", "-lc", req.get("command", "")], cwd=cwd, capture_output=True,
                               timeout=int(req.get("timeout", 600)), text=True)
            self._json(200, {"code": p.returncode, "stdout": p.stdout[-MAX_OUT:], "stderr": p.stderr[-MAX_OUT:], "timedOut": False})
        except subprocess.TimeoutExpired as e:
            self._json(200, {"code": -1, "stdout": str(e.stdout or "")[-MAX_OUT:], "stderr": str(e.stderr or "")[-MAX_OUT:], "timedOut": True})

    def do_PUT(self):
        if not self._auth():
            return
        parts, q = self._route()
        if len(parts) != 3 or parts[2] != "files":
            return self.send_error(404)
        try:
            dest = inside(run_dir(parts[1]), q.get("path", [""])[0])
        except ValueError as e:
            return self.send_error(400, str(e))
        dest.parent.mkdir(parents=True, exist_ok=True)
        remaining = int(self.headers.get("content-length", 0))
        with open(dest, "wb") as f:
            while remaining > 0:
                chunk = self.rfile.read(min(remaining, 1 << 20))
                if not chunk:
                    break
                f.write(chunk)
                remaining -= len(chunk)
        self._json(200, {"ok": True})

    def do_GET(self):
        if not self._auth():
            return
        parts, q = self._route()
        if len(parts) != 3 or parts[2] != "files":
            return self.send_error(404)
        try:
            src = inside(run_dir(parts[1]), q.get("path", [""])[0])
        except ValueError as e:
            return self.send_error(400, str(e))
        if not src.is_file():
            return self.send_error(404)
        self.send_response(200)
        self.send_header("content-type", "application/octet-stream")
        self.send_header("content-length", str(src.stat().st_size))
        self.end_headers()
        with open(src, "rb") as f:
            shutil.copyfileobj(f, self.wfile)

    def do_DELETE(self):
        if not self._auth():
            return
        parts, _ = self._route()
        if len(parts) == 2 and parts[0] == "runs":
            shutil.rmtree(run_dir(parts[1]), ignore_errors=True)
            return self._json(200, {"ok": True})
        self.send_error(404)


if __name__ == "__main__":
    ROOT.mkdir(parents=True, exist_ok=True)
    port = int(os.environ.get("SANDBOX_PORT", "8787"))
    print(f"sandbox on :{port}, work root {ROOT}")
    ThreadingHTTPServer(("0.0.0.0", port), Handler).serve_forever()
