import { spawn, type ChildProcess } from "node:child_process";
import { chmodSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import EmbeddedPostgres from "embedded-postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * Real Postgres (embedded) + the real sandbox server. Model calls are scripted,
 * so this runs offline and costs nothing.
 */
const root = resolve(__dirname, "../../..");
process.env.SKILLS_DIR = join(root, "skills");
const PG_PORT = 55432, SB_PORT = 58787;
let pg: EmbeddedPostgres, sb: ChildProcess;

beforeAll(async () => {
  const dir = mkdtempSync(join(tmpdir(), "studio-pg-"));
  // As root (e.g. in CI containers) embedded-postgres runs as the "postgres" user, which needs access.
  if (process.getuid?.() === 0) chmodSync(dir, 0o777);
  pg = new EmbeddedPostgres({ databaseDir: join(dir, "data"), user: "studio", password: "studio", port: PG_PORT, persistent: false, createPostgresUser: process.getuid?.() === 0, initdbFlags: ["--lc-messages=C", "--locale=C"], onLog: () => {} });
  await pg.initialise();
  await pg.start();
  await pg.createDatabase("studio_test");
  process.env.DATABASE_URL = `postgres://studio:studio@localhost:${PG_PORT}/studio_test`;
  const { sql } = await import("../src/db/index.ts");
  await migrate(drizzle(sql()), { migrationsFolder: resolve(__dirname, "../drizzle") });

  sb = spawn("python3", [join(root, "sandbox/server.py")], {
    env: { ...process.env, WORK_ROOT: mkdtempSync(join(tmpdir(), "studio-sb-")), SANDBOX_TOKEN: "t", SANDBOX_PORT: String(SB_PORT) },
    stdio: "ignore",
  });
  process.env.SANDBOX_URL = `http://127.0.0.1:${SB_PORT}`;
  process.env.SANDBOX_TOKEN = "t";
  for (let i = 0; i < 50; i++) {
    try { await fetch(`${process.env.SANDBOX_URL}/runs/x/files?path=a`); break; } catch { await new Promise((r) => setTimeout(r, 100)); }
  }
}, 120_000);

afterAll(async () => {
  sb?.kill();
  const { sql } = await import("../src/db/index.ts");
  await sql().end({ timeout: 5 });
  await pg?.stop();
});

describe("database, queue and chat", () => {
  it("creates users and episodes, and merges card data", async () => {
    const { upsertUser, createEpisode, updateEpisode, listEpisodes } = await import("../src/episodes.ts");
    const u = await upsertUser("megha@example.com", "Megha");
    const again = await upsertUser("megha@example.com", "Megha");
    expect(again.id).toBe(u.id);
    const e = await createEpisode(u.id, "RSA-2048", "Was it cracked?");
    await updateEpisode(e.id, { data: { pkg: { title: "A" } } });
    const after = await updateEpisode(e.id, { stage: "script", data: { review: { notes: "n" } } });
    expect(after.stage).toBe("script");
    expect(after.data).toEqual({ pkg: { title: "A" }, review: { notes: "n" } });
    expect((await listEpisodes(u.id)).map((x) => x.title)).toContain("RSA-2048");
  });

  it("hands each queued run to exactly one worker", async () => {
    const { upsertUser, createEpisode } = await import("../src/episodes.ts");
    const { enqueueRun, claimRun, appendLog, finishRun, getRun } = await import("../src/queue.ts");
    const u = await upsertUser("q@example.com");
    const e = await createEpisode(u.id, "Queue test");
    const run = await enqueueRun(e.id, "engaging-narrative-script", "short please", "scripted:x");
    const [a, b] = await Promise.all([claimRun("w1"), claimRun("w2")]);
    const claimed = [a, b].filter(Boolean);
    expect(claimed).toHaveLength(1);
    expect(claimed[0]!.id).toBe(run.id);
    expect(claimed[0]!.status).toBe("running");
    await appendLog(run.id, { type: "info", text: "one" });
    await appendLog(run.id, { type: "tool", text: "two" });
    await finishRun(run.id, { summary: "done" });
    const r = await getRun(run.id);
    expect(r!.status).toBe("done");
    expect(r!.log.map((x) => x.text)).toEqual(["one", "two"]);
    expect(await claimRun("w3")).toBeNull();
  });

  it("runs a chat turn that loads a skill and edits the card, and keeps history", async () => {
    const { registerProvider } = await import("../src/models/index.ts");
    const { upsertUser, createEpisode, getEpisode } = await import("../src/episodes.ts");
    const { createConversation, chatTurn, getConversation } = await import("../src/chat.ts");
    let n = 0;
    const seenHistory: number[] = [];
    registerProvider("chatbot", () => ({
      id: "chatbot",
      async complete(req) {
        seenHistory.push(req.messages.length);
        n++;
        if (n === 1) return { stop: "tool_use", parts: [{ type: "tool_call", id: "1", name: "get_skill", input: { name: "engaging-narrative-script" } }] };
        if (n === 2) return { stop: "tool_use", parts: [{ type: "tool_call", id: "2", name: "update_episode", input: { patch: { script: "An AI paused Tetris. You see…", kind: "Engaging" } } }] };
        return { stop: "end", parts: [{ type: "text", text: "Wrote the script in your Engaging style." }] };
      },
    }));
    const u = await upsertUser("chat@example.com");
    const e = await createEpisode(u.id, "Tetris");
    const c = await createConversation(e.id, "chatbot:x");
    const events: string[] = [];
    const r = await chatTurn({ conversationId: c.id, episodeId: e.id, text: "Write the script", onEvent: (ev) => { events.push(ev.type); } });
    expect(r.reply).toMatch(/Engaging/);
    expect((await getEpisode(e.id))!.script).toMatch(/paused Tetris/);
    expect(events).toEqual(expect.arrayContaining(["tool", "result", "text"]));
    const stored = await getConversation(c.id, e.id);
    expect(stored!.messages.map((m) => m.role)).toEqual(["user", "assistant", "user", "assistant", "user", "assistant"]);
    expect(stored!.title).toBe("Write the script");
    // second turn sees the whole history
    n = 2;
    await chatTurn({ conversationId: c.id, episodeId: e.id, text: "Thanks" });
    expect(seenHistory.at(-1)).toBe(7);
  });

  it("imports the Studio prototype once", async () => {
    const { importStudio } = await import("../src/import-studio.ts");
    const file = join(root, "seed/studio-export.json");
    const first = await importStudio("megha@example.com", file);
    const second = await importStudio("megha@example.com", file);
    expect(first.added).toBe(22);
    expect(second).toEqual({ added: 0, skipped: 22 });
  });
});

describe("render sandbox", () => {
  it("runs commands and moves files inside a run folder", async () => {
    const { sandboxExec, sandboxGet, sandboxPut, sandboxCleanup } = await import("../src/sandbox.ts");
    await sandboxPut("r1", "in/hello.txt", new TextEncoder().encode("hi"));
    const r = await sandboxExec("r1", "cat in/hello.txt > out.txt && echo ok");
    expect(r.code).toBe(0);
    expect(r.stdout.trim()).toBe("ok");
    expect(new TextDecoder().decode(await sandboxGet("r1", "out.txt"))).toBe("hi");
    await sandboxCleanup("r1");
    await expect(sandboxGet("r1", "out.txt")).rejects.toThrow(/404/);
  });

  it("refuses paths that escape the run folder and requests without the token", async () => {
    const { sandboxPut } = await import("../src/sandbox.ts");
    await expect(sandboxPut("r2", "../../etc/x", new Uint8Array([1]))).rejects.toThrow(/400/);
    const res = await fetch(`${process.env.SANDBOX_URL}/runs/r2/exec`, { method: "POST", body: "{}" });
    expect(res.status).toBe(401);
  });

  it("times out runaway commands", async () => {
    const { sandboxExec } = await import("../src/sandbox.ts");
    const r = await sandboxExec("r3", "sleep 5", 1);
    expect(r.timedOut).toBe(true);
  });
});
