# EvalSquared Studio: notes for Claude

Megha's app for making YouTube explainers with her own skills on any model. Read README.md for the architecture.

## Ground rules
- `skills/` holds Megha's skills and they are the product. Don't edit a SKILL.md unless she asks. Their stage and sandbox needs live in `skills/skills.config.json`.
- Everything model-facing goes through `packages/core/src/loop.ts` (`agentLoop`) and the neutral message format in `models/types.ts`. Never call a provider SDK from app code.
- Card fields mirror the claude.ai Studio prototype:
  - stages: idea, script, record, animate (review lives inside it), package (Package & Shorts), posted
  - `episodes.data`: pkg, shorts, review, post, files, scriptDoc
- The script style (Engaging, Educational or Conversational) is chosen when a card moves to Script.
- Every episode has a `folder` name in PascalCase (RSA2048, FrontierModels2026…). Media for an episode belongs together under it.

## Commands
- `npm run typecheck`, `npm test`, `npm run build -w apps/web` must all pass before pushing. CI runs the same three.
- Schema change:
  1. Edit `packages/core/src/db/schema.ts`.
  2. Run `npx drizzle-kit generate --name <what>` in `packages/core`.
  3. Commit the SQL. Never edit an applied migration.
- Tests use embedded Postgres and the real sandbox server with scripted models, so they need no API keys or network.

## Workflow
- Work on a branch and open a PR to `main`. Megha merges.
- Don't commit `.env` or any key.
