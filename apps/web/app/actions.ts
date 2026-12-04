"use server";

import { revalidatePath } from "next/cache";
import { resolve } from "node:path";
import { addAsset, createEpisode, importStudio, enqueueRun, getEpisode, storage, updateEpisode, type EpisodePatch, type Stage } from "@studio/core";
import { requireUser } from "@/auth";

async function own(id: string) {
  const u = await requireUser();
  const e = await getEpisode(id, u.id);
  if (!e) throw new Error("Not found");
  return e;
}

export async function newEpisode(form: FormData) {
  const u = await requireUser();
  const title = String(form.get("title") ?? "").trim();
  if (title) await createEpisode(u.id, title, String(form.get("pitch") ?? ""));
  revalidatePath("/");
}

export async function moveEpisode(id: string, stage: Stage) {
  await own(id);
  await updateEpisode(id, { stage });
  revalidatePath("/");
}

export async function saveEpisode(id: string, patch: EpisodePatch) {
  await own(id);
  await updateEpisode(id, patch);
  revalidatePath(`/episodes/${id}`);
}

/** Queue one of the creator's skills for this episode, on any model. */
export async function runSkillAction(id: string, skill: string, instructions: string, model?: string) {
  await own(id);
  const run = await enqueueRun(id, skill, instructions, model || undefined);
  revalidatePath(`/episodes/${id}`);
  return run.id;
}

/** Step 1 of a recording upload: a presigned URL the browser PUTs to. */
export async function startUpload(id: string, fileName: string, mime: string) {
  await own(id);
  const key = storage.keyFor(id, fileName);
  return { key, url: await storage.uploadUrl(key, mime) };
}

/** Step 2: register the uploaded take on the episode and make it the chosen one. */
export async function finishTakeUpload(id: string, key: string, fileName: string, mime: string, bytes: number, durationSec: number) {
  const e = await own(id);
  const a = await addAsset({ episodeId: id, kind: "take", storageKey: key, fileName, mime, bytes, durationSec });
  await updateEpisode(id, { data: { ...e.data, chosenTakeId: a.id } });
  revalidatePath(`/episodes/${id}`);
  return a.id;
}

/** Load the episodes from the claude.ai Studio prototype. Safe to run twice. */
export async function importStudioAction() {
  const u = await requireUser();
  await importStudio(u.email, resolve(process.cwd(), "../../seed/studio-export.json"));
  revalidatePath("/");
}
