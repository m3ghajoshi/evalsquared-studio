import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { parse as parseYaml } from "yaml";
import type { Stage } from "./db/schema.ts";

/**
 * A skill is a folder with a SKILL.md (frontmatter + instructions) and any
 * helper files. Skills are the product: the runner loads them for any model.
 */
export type Skill = {
  name: string;
  description: string;
  instructions: string;
  dir: string;
  /** Other files in the folder (scripts, references) the model may read */
  files: string[];
  /** From skills.config.json */
  stage?: Stage;
  model?: string;
  needsSandbox: boolean;
  label?: string;
};

type SkillConfig = Record<string, { stage?: Stage; model?: string; needsSandbox?: boolean; label?: string }>;

export function skillsDir() {
  return resolve(process.env.SKILLS_DIR ?? join(process.cwd(), "skills"));
}

function walk(dir: string, base = dir): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p, base) : [p.slice(base.length + 1)];
  });
}

export function parseSkillMd(md: string): { meta: Record<string, string>; body: string } {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { meta: {}, body: md };
  const meta = (parseYaml(m[1]) ?? {}) as Record<string, string>;
  return { meta, body: m[2].trim() };
}

export function loadSkills(dir = skillsDir()): Skill[] {
  if (!existsSync(dir)) return [];
  const cfgPath = join(dir, "skills.config.json");
  const cfg: SkillConfig = existsSync(cfgPath) ? JSON.parse(readFileSync(cfgPath, "utf8")) : {};
  return readdirSync(dir)
    .filter((f) => existsSync(join(dir, f, "SKILL.md")))
    .map((f) => {
      const sdir = join(dir, f);
      const { meta, body } = parseSkillMd(readFileSync(join(sdir, "SKILL.md"), "utf8"));
      const name = String(meta.name ?? f);
      const c = cfg[name] ?? {};
      return {
        name,
        description: String(meta.description ?? ""),
        instructions: body,
        dir: sdir,
        files: walk(sdir).filter((p) => p !== "SKILL.md"),
        stage: c.stage,
        model: c.model,
        needsSandbox: c.needsSandbox ?? false,
        label: c.label,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getSkill(name: string): Skill {
  const s = loadSkills().find((x) => x.name === name);
  if (!s) throw new Error(`Unknown skill: ${name}`);
  return s;
}

export const skillsForStage = (stage: Stage) => loadSkills().filter((s) => s.stage === stage);
