import { resolve } from "node:path";
import { loadCases, runCase, type CaseResult } from "./run.ts";

/**
 * npm run evals -- --skill engaging-narrative-script --models anthropic:claude-opus-5-5,google:<model-id>
 * Runs every case for the skill on every model and prints a pass table.
 * Only skills that don't need the render sandbox run here.
 */
function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

const root = resolve(process.cwd(), "../..");
process.env.SKILLS_DIR ??= resolve(root, "skills");
const cases = loadCases(resolve(root, "evals/cases"), arg("skill"));
const models = (arg("models") ?? process.env.DEFAULT_MODEL ?? "anthropic:claude-opus-5-5").split(",");
const judgeModel = arg("judge");

if (!cases.length) {
  console.log("No eval cases found. Add JSON files under evals/cases/<skill>/.");
  process.exit(0);
}

const all: CaseResult[] = [];
for (const m of models) {
  for (const c of cases) {
    process.stdout.write(`${m}  ${c.name} … `);
    const r = await runCase(c, m, judgeModel);
    all.push(r);
    console.log(r.pass ? "PASS" : "FAIL", r.error ? `(${r.error})` : "", `${(r.ms / 1000).toFixed(0)}s`);
    for (const x of r.results.filter((x) => !x.pass)) console.log(`   ✗ ${x.check.type} ${"field" in x.check ? x.check.field : ""}: ${x.detail}`);
  }
}

console.log("\nPass rate by model");
for (const m of models) {
  const rs = all.filter((r) => r.model === m);
  console.log(`  ${m.padEnd(40)} ${rs.filter((r) => r.pass).length}/${rs.length}`);
}
