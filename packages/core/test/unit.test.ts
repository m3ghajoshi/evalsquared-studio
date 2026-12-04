import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { agentLoop, type ToolDef } from "../src/loop.ts";
import { registerProvider, resolveModel, type ModelProvider } from "../src/models/index.ts";
import { loadSkills, parseSkillMd } from "../src/skills.ts";
import { cardToEpisode } from "../src/import-studio.ts";
import { runSkill, systemPrompt } from "../src/agent.ts";

process.env.SKILLS_DIR = resolve(__dirname, "../../../skills");

/** A scripted model: returns the given replies in order. */
function scripted(replies: Awaited<ReturnType<ModelProvider["complete"]>>[]): ModelProvider {
  let i = 0;
  return { id: "scripted", complete: async () => replies[Math.min(i++, replies.length - 1)] };
}

describe("skills", () => {
  it("parses SKILL.md frontmatter", () => {
    const { meta, body } = parseSkillMd("---\nname: demo\ndescription: \"Does a thing: well\"\n---\n# Body\nSteps");
    expect(meta.name).toBe("demo");
    expect(meta.description).toBe("Does a thing: well");
    expect(body).toBe("# Body\nSteps");
  });

  it("loads all ten channel skills with their step and sandbox needs", () => {
    const skills = loadSkills();
    expect(skills.map((s) => s.name)).toEqual(expect.arrayContaining([
      "engaging-narrative-script", "educational-script-writer", "youtube-script-writer", "conversational-script-editor",
      "ted-ed-style-video", "viral-animated-style", "vox-style-video",
      "youtube-video-packaging", "youtube-shorts-from-episode", "youtube-to-substack",
    ]));
    const ted = skills.find((s) => s.name === "ted-ed-style-video")!;
    expect(ted.stage).toBe("animate");
    expect(ted.needsSandbox).toBe(true);
    expect(ted.instructions.length).toBeGreaterThan(500);
    expect(systemPrompt(ted)).toContain("save_output");
  });
});

describe("models", () => {
  it("resolves provider:model specs and rejects bad ones", () => {
    registerProvider("scripted", () => scripted([]));
    expect(resolveModel("scripted:abc").model).toBe("abc");
    expect(() => resolveModel("nope")).toThrow(/provider:model-id/);
    expect(() => resolveModel("ghost:x")).toThrow(/No provider/);
  });
});

describe("agent loop", () => {
  it("runs tools, feeds results back, and stops when the model is done", async () => {
    registerProvider("loop1", () => scripted([
      { stop: "tool_use", parts: [{ type: "tool_call", id: "a", name: "echo", input: { v: 1 } }] },
      { stop: "end", parts: [{ type: "text", text: "all done" }] },
    ]));
    const seen: unknown[] = [];
    const echo: ToolDef = { spec: { name: "echo", description: "", parameters: { type: "object", properties: {} } }, run: async (i) => { seen.push(i); return "ok"; } };
    const r = await agentLoop({ modelSpec: "loop1:x", system: "", messages: [{ role: "user", parts: [{ type: "text", text: "go" }] }], tools: [echo] });
    expect(seen).toEqual([{ v: 1 }]);
    expect(r.lastText).toBe("all done");
    expect(r.added).toHaveLength(3); // assistant call, tool result, assistant text
    expect(r.added[1].parts[0]).toMatchObject({ type: "tool_result", output: "ok" });
  });

  it("returns tool errors to the model instead of crashing", async () => {
    registerProvider("loop2", () => scripted([
      { stop: "tool_use", parts: [{ type: "tool_call", id: "a", name: "missing", input: {} }] },
      { stop: "end", parts: [{ type: "text", text: "recovered" }] },
    ]));
    const r = await agentLoop({ modelSpec: "loop2:x", system: "", messages: [{ role: "user", parts: [{ type: "text", text: "go" }] }], tools: [] });
    expect(r.added[1].parts[0]).toMatchObject({ type: "tool_result", isError: true });
    expect(r.lastText).toBe("recovered");
  });

  it("stops a model that never finishes", async () => {
    registerProvider("loop3", () => scripted([{ stop: "tool_use", parts: [{ type: "tool_call", id: "a", name: "missing", input: {} }] }]));
    await expect(agentLoop({ modelSpec: "loop3:x", system: "", messages: [], tools: [], maxSteps: 3 })).rejects.toThrow(/3 steps/);
  });

  it("runs a script skill end to end and saves onto the episode", async () => {
    registerProvider("writer", () => scripted([
      { stop: "tool_use", parts: [{ type: "tool_call", id: "1", name: "get_episode", input: {} }] },
      { stop: "tool_use", parts: [{ type: "tool_call", id: "2", name: "update_episode", input: { patch: { script: "You see, it paused." } } }] },
      { stop: "end", parts: [{ type: "text", text: "Script saved." }] },
    ]));
    let ep: Record<string, unknown> = { id: "e", title: "Tetris", data: {} };
    const r = await runSkill({
      skill: loadSkills().find((s) => s.name === "engaging-narrative-script")!,
      modelSpec: "writer:x",
      ctx: { getEpisode: async () => ep as never, updateEpisode: async (p) => { ep = { ...ep, ...p }; } },
    });
    expect(ep.script).toBe("You see, it paused.");
    expect(r.summary).toBe("Script saved.");
  });
});

describe("Studio import", () => {
  it("maps prototype cards onto episodes", () => {
    const e = cardToEpisode({ id: "x", title: "T", stage: "shorts", anim: "vox", folder: "F", video: "v.mp4", shorts: [{ title: "s", caption: "c", file: "s1.mp4" }] }, "owner");
    expect(e.stage).toBe("package");
    expect(e.animSkill).toBe("vox-style-video");
    expect(e.data.importedFrom).toBe("studio:x");
    expect(e.data.files).toEqual({ video: "v.mp4", shorts: ["s1.mp4"] });
    expect(e.data.shorts).toEqual([{ title: "s", caption: "c" }]);
  });
});
