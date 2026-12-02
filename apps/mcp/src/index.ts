import { resolve } from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  STAGES, createEpisode, enqueueRun, getEpisode, getRun, getSkill, listAssets, listEpisodes, loadSkills, updateEpisode, upsertUser,
} from "@studio/core";

/**
 * Studio as a connector for any chat app that speaks MCP (Claude, ChatGPT,
 * Gemini, Cursor...). The chat model reads your skills with get_skill and
 * follows them itself for writing; heavy renders go to the worker with run_skill.
 *
 * This first version runs over stdio for one creator (STUDIO_USER_EMAIL).
 * A hosted version would serve Streamable HTTP with OAuth per user.
 */
process.env.SKILLS_DIR ??= resolve(process.cwd(), "../../skills");
const owner = await upsertUser(process.env.STUDIO_USER_EMAIL ?? "me@example.com");
const text = (v: unknown) => ({ content: [{ type: "text" as const, text: typeof v === "string" ? v : JSON.stringify(v, null, 2) }] });

const server = new McpServer({ name: "evalsquared-studio", version: "0.1.0" });

server.tool("list_episodes", "List the creator's episodes with their stage.", {}, async () =>
  text((await listEpisodes(owner.id)).map(({ id, title, stage, kind }) => ({ id, title, stage, kind }))),
);

server.tool("get_episode", "Read one episode: script, packaging, Shorts, and its files.", { id: z.string() }, async ({ id }) => {
  const e = await getEpisode(id, owner.id);
  if (!e) return text("Not found");
  return text({ ...e, assets: await listAssets(id) });
});

server.tool("create_episode", "Add a new idea to the board.", { title: z.string(), pitch: z.string().optional() }, async ({ title, pitch }) =>
  text(await createEpisode(owner.id, title, pitch)),
);

server.tool(
  "update_episode",
  "Save to an episode: script, stage, kind (Engaging | Educational | Conversational), or data (pkg, shorts, review, post).",
  {
    id: z.string(),
    title: z.string().optional(),
    script: z.string().optional(),
    stage: z.enum(STAGES).optional(),
    kind: z.string().optional(),
    data: z.record(z.unknown()).optional(),
  },
  async ({ id, ...patch }) => {
    if (!(await getEpisode(id, owner.id))) return text("Not found");
    return text(await updateEpisode(id, patch as never));
  },
);

server.tool("list_skills", "The creator's skills and which step each one is for.", {}, async () =>
  text(loadSkills().map(({ name, description, stage, needsSandbox, label }) => ({ name, label, stage, description, runsInSandbox: needsSandbox }))),
);

server.tool(
  "get_skill",
  "Read a skill's full instructions. Follow them when writing (scripts, packaging copy) in this chat.",
  { name: z.string() },
  async ({ name }) => {
    const s = getSkill(name);
    return text(`# ${s.name}\n${s.description}\n\n${s.instructions}`);
  },
);

server.tool(
  "run_skill",
  "Run a skill on the server for an episode (use for animation, Shorts and anything that renders files). Returns a run id to check with get_run.",
  { episode_id: z.string(), skill: z.string(), instructions: z.string().optional(), model: z.string().optional() },
  async ({ episode_id, skill, instructions, model }) => {
    if (!(await getEpisode(episode_id, owner.id))) return text("Not found");
    const run = await enqueueRun(episode_id, skill, instructions ?? "", model);
    return text({ runId: run.id, status: run.status, model: run.model });
  },
);

server.tool("get_run", "Check a skill run's status and log.", { id: z.string() }, async ({ id }) => text(await getRun(id)));

await server.connect(new StdioServerTransport());
