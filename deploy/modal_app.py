"""
EvalSquared Studio on Modal: the render sandbox and the job runner.

Two separate containers, on purpose:
  - sandbox: runs the code a model writes while following a skill (ffmpeg,
    WhisperX, Remotion...). It holds no keys except the token that guards it.
  - worker:  claims queued skill runs from Postgres, talks to the models, and
    drives the sandbox. It holds the app's keys and never runs model code.

The worker wakes every minute, works through the queue, and exits, so you
pay only for the seconds it runs. Deployed by .github/workflows/deploy-modal.yml.

Modal secrets this expects (create them in the Modal dashboard):
  evalsquared          DATABASE_URL, S3_*, model API keys, SANDBOX_TOKEN
  evalsquared-sandbox  SANDBOX_TOKEN only (same value as above)
"""

import os
import subprocess
from pathlib import Path

import modal

ROOT = Path(__file__).resolve().parent.parent
app = modal.App("evalsquared")

# ---- Sandbox: the image from sandbox/Dockerfile --------------------------------
sandbox_image = modal.Image.from_dockerfile(
    str(ROOT / "sandbox" / "Dockerfile"),
    context_dir=str(ROOT / "sandbox"),
).dockerfile_commands(["USER root"])  # Modal's runtime needs root; Modal isolates each container.


@app.function(
    image=sandbox_image,
    secrets=[modal.Secret.from_name("evalsquared-sandbox")],
    cpu=4.0,
    memory=8192,
    timeout=60 * 60,
    max_containers=1,        # a run's files live on this container's disk, so keep one
    scaledown_window=20 * 60,  # stay warm between the steps of a render
)
@modal.concurrent(max_inputs=50)
@modal.web_server(8787, startup_timeout=60)
def sandbox():
    env = {**os.environ, "SANDBOX_PORT": "8787"}
    subprocess.Popen(["python", "/srv/server.py"], env=env)


# ---- Worker: Node job runner ------------------------------------------------------
_ignore = ["**/node_modules", "**/.next", "**/*.tsbuildinfo"]
worker_image = (
    modal.Image.from_registry("node:22-slim", add_python="3.12")
    .add_local_file(str(ROOT / "package.json"), "/app/package.json", copy=True)
    .add_local_file(str(ROOT / "package-lock.json"), "/app/package-lock.json", copy=True)
    # npm ci checks every workspace in the lockfile, so the other apps' package.json come too.
    .add_local_file(str(ROOT / "apps/web/package.json"), "/app/apps/web/package.json", copy=True)
    .add_local_file(str(ROOT / "apps/mcp/package.json"), "/app/apps/mcp/package.json", copy=True)
    .add_local_dir(str(ROOT / "packages/core"), "/app/packages/core", copy=True, ignore=_ignore)
    .add_local_dir(str(ROOT / "apps/worker"), "/app/apps/worker", copy=True, ignore=_ignore)
    .run_commands("cd /app && npm ci --no-audit --no-fund -w @studio/core -w @studio/worker")
    .add_local_dir(str(ROOT / "skills"), "/app/skills")
)


@app.function(
    image=worker_image,
    secrets=[modal.Secret.from_name("evalsquared")],
    schedule=modal.Period(minutes=1),
    timeout=2 * 60 * 60,
    memory=2048,
)
def drain_queue():
    env = {
        **os.environ,
        "WORKER_DRAIN": "1",
        "SANDBOX_URL": sandbox.get_web_url(),
        "SKILLS_DIR": "/app/skills",
    }
    subprocess.run(
        ["npx", "tsx", "src/index.ts"], cwd="/app/apps/worker", env=env, check=True
    )
