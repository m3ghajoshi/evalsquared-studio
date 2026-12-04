import { and, asc, desc, eq } from "drizzle-orm";
import { chatMessages, conversations, db, type Conversation } from "./db/index.ts";
import { getEpisode, listAssets, listRuns, updateEpisode } from "./episodes.ts";
import { agentLoop, type AgentEvent, type ToolDef } from "./loop.ts";
import type { Message } from "./models/index.ts";
import { enqueueRun } from "./queue.ts";
import { getSkill, loadSkills } from "./skills.ts";

/**
 * In-app chat about one episode. The model can read and edit the card, pull
 * any of the creator's skills and follow it, and start renders on the worker.
 */
const CHAT_SYSTEM = `You are the creator's production partner in EvalSquared Studio, working on one episode of their YouTube channel.
The creator's own skills are how this channel's work gets done: before writing or editing a script, packaging copy, Shorts captions or a Substack post, load the matching skill with get_skill and follow it.
Save what you write onto the episode card with update_episode, then tell the creator what changed in a sentence or two. Don't paste a whole script back into the chat unless they ask.
Anything that renders files (animation, Shorts, thumbnails) runs on the server: start it with run_skill and say it's running.
Ask a question only when the answer changes what you'd write; otherwise make a sensible choice and say what you chose.`;

const obj = (properties: Record<string, unknown>, required: string[] = []) => ({ type: "object" as const, properties, required });

export function chatTools(episodeId: string, modelSpec: string): ToolDef[] {
  return [
    {
      spec: { name: "get_episode", description: "Read the episode: title, pitch, notes, kind (script style), stage, script, data (pkg, shorts, review, post), its files and recent skill runs.", parameters: obj({}) },
      async run() {
        const [e, assets, runs] = await Promise.all([getEpisode(episodeId), listAssets(episodeId), listRuns(episodeId)]);
        return JSON.stringify({
          ...e,
          assets: assets.map(({ id, kind, fileName, durationSec }) => ({ id, kind, fileName, durationSec })),
          runs: runs.slice(0, 5).map(({ id, skill, status, summary, error }) => ({ id, skill, status, summary, error })),
        });
      },
    },
    {
      spec: {
        name: "update_episode",
        description: "Save changes to the episode card. Pass only what changes. data merges one level deep (pkg, shorts, review, post).",
        parameters: obj({ patch: { type: "object", description: "Fields: title, pitch, notes, kind, stage, script, data" } }, ["patch"]),
      },
      async run(input) {
        const allowed = ["title", "pitch", "notes", "kind", "stage", "animSkill", "script", "data"];
        const patch = Object.fromEntries(Object.entries((input.patch ?? {}) as Record<string, unknown>).filter(([k]) => allowed.includes(k)));
        await updateEpisode(episodeId, patch);
        return "saved";
      },
    },
    {
      spec: { name: "list_skills", description: "The creator's skills, with the step each is for.", parameters: obj({}) },
      async run() {
        return JSON.stringify(loadSkills().map(({ name, label, stage, description, needsSandbox }) => ({ name, label, stage, description, rendersFiles: needsSandbox })));
      },
    },
    {
      spec: { name: "get_skill", description: "Load one skill's full instructions so you can follow them here.", parameters: obj({ name: { type: "string" } }, ["name"]) },
      async run(input) {
        const s = getSkill(String(input.name));
        return `# ${s.name}\n${s.description}\n\n${s.instructions}`;
      },
    },
    {
      spec: {
        name: "run_skill",
        description: "Start a skill on the server for this episode (animation, Shorts, packaging with thumbnails). Returns a run id; the creator sees progress on the page.",
        parameters: obj({ skill: { type: "string" }, instructions: { type: "string", description: "Notes for the run" } }, ["skill"]),
      },
      async run(input) {
        const run = await enqueueRun(episodeId, String(input.skill), String(input.instructions ?? ""), modelSpec);
        return JSON.stringify({ runId: run.id, status: run.status });
      },
    },
  ];
}

export async function listConversations(episodeId: string) {
  return db().select().from(conversations).where(eq(conversations.episodeId, episodeId)).orderBy(desc(conversations.updatedAt));
}

export async function getConversation(id: string, episodeId: string) {
  const [c] = await db().select().from(conversations).where(and(eq(conversations.id, id), eq(conversations.episodeId, episodeId)));
  if (!c) return null;
  const msgs = await db().select().from(chatMessages).where(eq(chatMessages.conversationId, id)).orderBy(asc(chatMessages.createdAt));
  return { ...c, messages: msgs };
}

export async function createConversation(episodeId: string, model: string, skill?: string | null, title = "Chat") {
  const [c] = await db().insert(conversations).values({ episodeId, model, skill: skill ?? null, title }).returning();
  return c;
}

function systemFor(convo: Conversation, episodeTitle: string) {
  let sys = `${CHAT_SYSTEM}\n\nThe episode is "${episodeTitle}". Start by reading it with get_episode if you need its details.`;
  if (convo.skill) {
    const s = getSkill(convo.skill);
    sys += `\n\nThis conversation is anchored on the creator's "${s.name}" skill. Follow it:\n\n${s.instructions}`;
  }
  return sys;
}

/**
 * One chat turn: store the creator's message, run the model with tools until it
 * answers, store everything it said and did. Events stream to the caller.
 */
export async function chatTurn(opts: {
  conversationId: string;
  episodeId: string;
  text: string;
  model?: string;
  onEvent?: (e: AgentEvent) => void | Promise<void>;
}) {
  const convo = await getConversation(opts.conversationId, opts.episodeId);
  if (!convo) throw new Error("conversation not found");
  const ep = await getEpisode(opts.episodeId);
  if (!ep) throw new Error("episode not found");
  const modelSpec = opts.model || convo.model;
  if (opts.model && opts.model !== convo.model) await db().update(conversations).set({ model: opts.model }).where(eq(conversations.id, convo.id));

  const userMsg: Message = { role: "user", parts: [{ type: "text", text: opts.text }] };
  await db().insert(chatMessages).values({ conversationId: convo.id, role: "user", parts: userMsg.parts });
  const history: Message[] = convo.messages.map((m) => ({ role: m.role, parts: m.parts }));

  const { added, lastText } = await agentLoop({
    modelSpec,
    system: systemFor(convo, ep.title),
    messages: [...history, userMsg],
    tools: chatTools(opts.episodeId, modelSpec),
    maxSteps: 25,
    onEvent: opts.onEvent,
  });
  // Messages are stored one by one so their order (and created_at) matches the conversation.
  for (const m of added) await db().insert(chatMessages).values({ conversationId: convo.id, role: m.role, parts: m.parts });
  const title = convo.messages.length ? convo.title : opts.text.slice(0, 60);
  await db().update(conversations).set({ updatedAt: new Date(), title }).where(eq(conversations.id, convo.id));
  return { reply: lastText };
}
