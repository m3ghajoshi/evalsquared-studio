import { agentLoop, type AgentEvent } from "./loop.ts";
import type { Message } from "./models/index.ts";
import type { Skill } from "./skills.ts";
import { runTool, toolSpecs, type ToolContext } from "./tools.ts";

export type { AgentEvent } from "./loop.ts";

const BASE_SYSTEM = `You are running one of the creator's own skills inside EvalSquared Studio.
Follow the skill's instructions closely; they are the creator's craft and take priority over your defaults.
Nobody is watching live, so do not ask questions. Where the skill says to ask, pick the most reasonable option and say what you picked in your final summary.
Use the tools to read the episode, run code, and save results onto the episode card. Save finished files with save_output.
When you're done, reply with a short plain summary of what you made and any choices you made.

About this environment: the skill may mention tools from where it was first written (device_bash, "Megha's computer", connected folders, SendUserFile, project docs, Visualizer, artifacts). Here, all code runs in this run's sandbox folder through bash; finished files go to the episode with save_output; text goes onto the card with update_episode.
Already installed in the sandbox: ffmpeg/ffprobe; Python 3 with numpy, scipy, pillow, opencv, noisereduce, pyloudnorm, pretty_midi, whisperx, faster-whisper, cairosvg, sherpa-onnx; FluidSynth with a GM SoundFont at $SOUNDFONT; Node 22 with a ready Remotion project at $REMOTION_TEMPLATE (copy it, don't reinstall); fonts Inter, Anton, Libre Caslon Text, Permanent Marker and Special Elite. Install anything else you need with pip or npm inside the run folder.`;

export function systemPrompt(skill: Skill) {
  const files = skill.files.length ? `\n\nThe skill's helper files are in ./skill/ in the sandbox:\n${skill.files.map((f) => `- skill/${f}`).join("\n")}` : "";
  return `${BASE_SYSTEM}\n\n# Skill: ${skill.name}\n${skill.description}\n\n${skill.instructions}${files}`;
}

/** Run one skill unattended for an episode, on any model. */
export async function runSkill(opts: {
  skill: Skill;
  modelSpec: string;
  ctx: ToolContext;
  instructions?: string;
  maxSteps?: number;
  onEvent?: (e: AgentEvent) => void | Promise<void>;
}): Promise<{ summary: string; messages: Message[]; steps: number }> {
  const first: Message = {
    role: "user",
    parts: [{ type: "text", text: `Run the "${opts.skill.name}" skill for this episode. Start with get_episode.${opts.instructions ? `\n\nNotes from the creator:\n${opts.instructions}` : ""}` }],
  };
  await opts.onEvent?.({ type: "info", text: `Running ${opts.skill.name} on ${opts.modelSpec}` });
  const { added, lastText, steps } = await agentLoop({
    modelSpec: opts.modelSpec,
    system: systemPrompt(opts.skill),
    messages: [first],
    tools: toolSpecs(!!opts.ctx.sandbox).map((spec) => ({ spec, run: (input) => runTool(opts.ctx, spec.name, input) })),
    maxSteps: opts.maxSteps ?? 60,
    onEvent: opts.onEvent,
  });
  return { summary: lastText, messages: [first, ...added], steps };
}
