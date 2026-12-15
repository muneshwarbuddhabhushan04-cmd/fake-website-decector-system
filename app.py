"""Python entry point for AI FITYSTYLE.

Flask provides the public local entry point. The existing TypeScript/Express +
Vite application is started privately on port 3001 so the current React UI,
Firebase integration, Gemini routes and virtual try-on routes remain intact.
"""
from __future__ import annotations

import atexit
import os
import shutil
import signal
import subprocess
import sys
import time
from pathlib import Path

import requests
from flask import Flask, Response, jsonify, request

ROOT = Path(__file__).resolve().parent
BACKEND_PORT = int(os.getenv("FITYSTYLE_BACKEND_PORT", "3001"))
PUBLIC_PORT = int(os.getenv("PORT", "5000"))
BACKEND_URL = f"http://127.0.0.1:{BACKEND_PORT}"

app = Flask(__name__)
backend_process: subprocess.Popen | None = None


def start_backend() -> None:
    """Start the original app server without changing its feature code."""
    global backend_process
    if not (ROOT / "node_modules").exists():
        raise RuntimeError("Node dependencies are missing. Run: npm install")

    env = os.environ.copy()
    env["PORT"] = str(BACKEND_PORT)
    env.setdefault("NODE_ENV", "development")
    env.setdefault("DISABLE_HMR", "true")

    if os.name == "nt":
        npm = shutil.which("npm.cmd") or shutil.which("npm")
        if not npm:
            raise RuntimeError("Node.js and npm are required. Install Node.js first.")
        command = f'"{npm}" run dev'
        backend_process = subprocess.Popen(
            command, cwd=ROOT, env=env, shell=True,
            creationflags=getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0),
        )
    else:
        npm = shutil.which("npm")
        if not npm:
            raise RuntimeError("Node.js and npm are required. Install Node.js first.")
        backend_process = subprocess.Popen([npm, "run", "dev"], cwd=ROOT, env=env)

    # Wait until the original server is ready, or fail with a useful message.
    deadline = time.time() + 90
    last_error = None
    while time.time() < deadline:
        if backend_process.poll() is not None:
            raise RuntimeError("The app server stopped during startup. Check npm install and terminal output.")
        try:
            response = requests.get(f"{BACKEND_URL}/api/v1/health", timeout=2)
            if response.ok:
                return
        except requests.RequestException as exc:
            last_error = exc
        time.sleep(1)
    raise RuntimeError(f"App server did not become ready within 90 seconds. {last_error or ''}")


def stop_backend() -> None:
    global backend_process
    if backend_process and backend_process.poll() is None:
        backend_process.terminate()
        try:
            backend_process.wait(timeout=8)
        except subprocess.TimeoutExpired:
            backend_process.kill()
    backend_process = None


atexit.register(stop_backend)


@app.get("/python-health")
def python_health():
    return jsonify({"status": "ok", "entrypoint": "python app.py"})


@app.route("/", defaults={"path": ""}, methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
@app.route("/<path:path>", methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
def proxy_to_existing_app(path: str):
    """Forward UI, API calls, uploads and Vite assets to the original server."""
    target = f"{BACKEND_URL}/{path}" if path else f"{BACKEND_URL}/"
    if request.query_string:
        target += "?" + request.query_string.decode("latin-1")

    excluded_request_headers = {"host", "content-length", "connection"}
    headers = {k: v for k, v in request.headers.items() if k.lower() not in excluded_request_headers}
    try:
        upstream = requests.request(
            method=request.method,
            url=target,
            headers=headers,
            data=request.get_data(),
            cookies=request.cookies,
            allow_redirects=False,
            timeout=(10, 180),
        )
    except requests.RequestException as exc:
        return jsonify({"error": "AI FITYSTYLE backend is unavailable", "details": str(exc)}), 502

    excluded_response_headers = {"content-encoding", "content-length", "transfer-encoding", "connection"}
    response_headers = [(k, v) for k, v in upstream.headers.items() if k.lower() not in excluded_response_headers]
    return Response(upstream.content, status=upstream.status_code, headers=response_headers)


if __name__ == "__main__":
    try:
        start_backend()
    except Exception as exc:
        print(f"\n[AI FITYSTYLE] Startup failed: {exc}", file=sys.stderr)
        stop_backend()
        sys.exit(1)

    print(f"\nAI FITYSTYLE is running at http://127.0.0.1:{PUBLIC_PORT}")
    print("Keep this terminal open. Press Ctrl+C to stop the website.\n")
    try:
        app.run(host="127.0.0.1", port=PUBLIC_PORT, debug=False, threaded=True, use_reloader=False)
    except KeyboardInterrupt:
        pass
    finally:
        stop_backend()
