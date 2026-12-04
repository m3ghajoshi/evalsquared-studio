# EvalSquared Studio

Write, record, animate and ship videos with **your own skills** on **any model**.

The skills in `skills/` (script writers, TED-Ed / Viral / Vox animation, packaging, Shorts, Substack) are the product. The app loads them for whichever model you choose, gives the model tools to read and update an episode, and runs their code in a render sandbox.

```
            you ── web app (Next.js) ─────────── any chat app (Claude, ChatGPT, Gemini…)
                      │  board · teleprompter/recorder · package view      │ MCP connector
                      ▼                                                     ▼
                 Postgres  ◄──── skill runs (queue) ────►  worker ──► model (any provider)
                 episodes,                                    │           ▲
                 assets, runs                                 ▼           │ tools
                      ▲                                   sandbox  ───────┘
                      └────────── object storage (R2 / MinIO) ◄── renders, takes, thumbnails
```

## What's here

| Path | What it is |
|---|---|
| `skills/` | Your 10 channel skills, copied as-is, plus `skills.config.json`, which says which step each one belongs to and whether it needs the sandbox. |
| `packages/core` | The engine: skill loader, model adapters (Anthropic, OpenAI and OpenAI-compatible, Google), the agent loop, episode tools, Postgres schema, storage, job queue, evals. |
| `apps/web` | Next.js app: Google sign-in, the board (drag between steps), and the episode view for each step. Includes the teleprompter that records in the browser and uploads to storage, the skill runner, the live run log, and the Package & Shorts editor. |
| `apps/worker` | Claims queued skill runs, runs the agent with the right tools, and saves outputs to the episode. Run as many copies as you need. |
| `sandbox/` | A container with ffmpeg, Python audio tools and Node, where a skill's code runs, one folder per run. |
| `apps/mcp` | Studio as an MCP connector, so any chat app can list episodes, read your skills, save scripts and start renders. |
| `evals/` | Test cases per skill. `npm run evals` runs them on several models and prints pass rates. |
| `seed/` | Your 22 episodes from the claude.ai Studio prototype. Load them with `npm run import:studio -- --email you@gmail.com`. |

## How a skill runs (model-agnostic)

1. You pick a skill and a model (`anthropic:claude-opus-5-5`, `google:<id>`, `openai:<id>`, or any OpenAI-compatible endpoint) on an episode step. That queues a row in `skill_runs`.
2. The worker claims the run and builds a system prompt from the skill's `SKILL.md`. If the skill needs the sandbox, the worker copies the skill's folder into the run's sandbox folder.
3. The agent loop (`packages/core/src/agent.ts`) talks to the model through one neutral message format. The model calls tools:
   - `get_episode`
   - `update_episode`
   - `bash`, `read_file` and `write_file` (in the sandbox)
   - `fetch_asset` (for example, your chosen take)
   - `save_output` (uploads a render to storage and attaches it to the episode)
4. The run log streams to the episode page, and outputs appear on the card.

To add a model provider, implement `ModelProvider` (`packages/core/src/models/types.ts`, one method) and call `registerProvider`. Nothing else changes.

To add a skill, drop a folder with a `SKILL.md` into `skills/`, then add a line to `skills.config.json` with its step and whether it needs the sandbox.

## Chat inside the app

Every episode page has a chat panel.
- Talk to any model about the episode, for example "write the script in my Engaging style, under 3 minutes" or "make the hook punchier".
- The model loads the matching skill, edits the card directly, and can start renders on the worker.
- Threads are saved per episode in the neutral message format, so you can switch models mid-conversation.
- Code: `packages/core/src/chat.ts`, `apps/web/app/api/chat`, `apps/web/components/ChatPanel.tsx`.

## Run it locally

```bash
cp .env.example .env            # fill in AUTH_*, at least one model key
docker compose up -d            # Postgres, MinIO, sandbox
# create the "studio" bucket in MinIO: http://localhost:9001 (minio / minio-secret)
npm install
npm run db:migrate              # create tables
npm run import:studio -- --email you@gmail.com   # bring in your Studio episodes
npm run dev                     # web app on http://localhost:3000
npm run worker                  # in another terminal
```

For Google sign-in, create an OAuth client at console.cloud.google.com with redirect URI `http://localhost:3000/api/auth/callback/google`.

## Use it from a chat app (MCP)

```json
{
  "mcpServers": {
    "evalsquared-studio": {
      "command": "npm",
      "args": ["run", "mcp", "--prefix", "/path/to/evalsquared-studio"],
      "env": { "STUDIO_USER_EMAIL": "you@gmail.com" }
    }
  }
}
```

In the chat app, try: "List my episodes, read the engaging-narrative-script skill and write the Tetris script, then save it." Or: "Run vox-style-video on the RSA episode."

## Renders on Modal

`deploy/modal_app.py` runs two containers on Modal:
- **sandbox** runs the code a model writes while following a skill. It holds no keys except its own token.
- **drain_queue** is the job runner. It wakes every minute, works through queued skill runs, then exits, so you pay only while it renders.

GitHub deploys both on every merge to `main` that touches them (`.github/workflows/deploy-modal.yml`).

It needs:
- **In GitHub:** the repo secrets `MODAL_TOKEN_ID` and `MODAL_TOKEN_SECRET`.
- **In Modal:**
  - `evalsquared`: holds `DATABASE_URL`, `S3_*`, the model keys and `SANDBOX_TOKEN`.
  - `evalsquared-sandbox`: holds only `SANDBOX_TOKEN`, with the same value.

## Tests

`npm test` runs unit tests plus integration tests against a real embedded Postgres and the real sandbox server. Models are scripted, so it needs no keys and costs nothing. CI runs typecheck, tests and the web build on every push and pull request.

## Skill evals

```bash
npm run evals -- --skill engaging-narrative-script --models anthropic:claude-opus-5-5,google:<model-id>
```

- A case (`evals/cases/<skill>/<name>.json`) is a starting episode plus checks:
  - `nonempty`
  - `min_words` and `max_words`
  - `regex` (with `expect: false` for things that must not appear)
  - `judge`: a rubric graded by a model
- Run the cases before switching a skill to a new model.
- For now only script and copy skills run in evals. Render skills need the sandbox and will get their own harness, which compares the length, loudness and silence of the output files.

## Before real users

- **Sandbox isolation.** It runs model-written code. Give it no credentials, an internal network only, and CPU, memory and time limits. Use one container per run (Modal, Fly Machines, Firecracker) rather than one shared container.
- **YouTube upload.** Add the `youtube.upload` scope to sign-in and submit the app for Google's verification, which takes weeks.
- **Previews.** Add Mux or Cloudflare Stream for streamable previews and Shorts clips, instead of serving raw files.
- **Hosted MCP.** Serve it over Streamable HTTP with OAuth per user, instead of stdio for one user.
- **Billing.** Add billing and per-user quotas on model and render spend.
- **Rendering at scale.** Remotion's cloud rendering is an option once the animation skills settle on Remotion.

Studio's card fields from the claude.ai prototype map onto `episodes.data` (pkg, shorts, review, post), so those cards can be imported.
