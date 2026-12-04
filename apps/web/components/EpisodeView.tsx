"use client";

import { useEffect, useState, useTransition } from "react";
import type { Asset, Conversation, Episode, EpisodeData, SkillRun, Stage } from "@studio/core";
import { moveEpisode, runSkillAction, saveEpisode } from "@/app/actions";
import { STAGE_INFO } from "./stages";
import ChatPanel from "./ChatPanel";
import Teleprompter from "./Teleprompter";

type SkillInfo = { name: string; label: string; stage: Stage | null; description: string; needsSandbox: boolean };
type AssetWithUrl = Asset & { url: string; originalUrl: string; posterUrl: string | null };

export default function EpisodeView(props: {
  episode: Episode; assets: AssetWithUrl[]; runs: SkillRun[]; conversations: Conversation[]; skills: SkillInfo[]; providers: string[]; defaultModel: string;
}) {
  const { episode: ep, assets } = props;
  const [view, setView] = useState<Stage>(ep.stage);
  const [, start] = useTransition();
  const save = (patch: Parameters<typeof saveEpisode>[1]) => start(() => saveEpisode(ep.id, patch));
  const setData = (d: Partial<EpisodeData>) => save({ data: { ...ep.data, ...d } });
  const stageSkills = props.skills.filter((s) => s.stage === view);
  const video = assets.find((a) => a.id === ep.data.mainVideoAssetId) ?? [...assets].reverse().find((a) => a.kind === "video");
  const thumb = assets.find((a) => a.id === ep.data.thumbnailAssetId) ?? [...assets].reverse().find((a) => a.kind === "thumbnail");
  const shorts = assets.filter((a) => a.kind === "short");

  return (
    <>
      <h1 style={{ marginBottom: 0 }}>
        <input key={ep.title} type="text" defaultValue={ep.title} onBlur={(e) => e.target.value !== ep.title && save({ title: e.target.value })} style={{ fontSize: 28, fontWeight: 800, border: 0, background: "transparent", padding: 0 }} />
      </h1>
      <nav className="steps" aria-label="Steps">
        {STAGE_INFO.map((s) => (
          <button key={s.k} aria-current={view === s.k} onClick={() => setView(s.k)} style={{ borderColor: ep.stage === s.k ? s.c : undefined }}>
            {s.n}
          </button>
        ))}
      </nav>
      <div className="cols2">
        <section key={String(ep.updatedAt)}>
          {view === "idea" && (
            <>
              <label className="f">Pitch</label>
              <textarea rows={3} defaultValue={ep.pitch} onBlur={(e) => save({ pitch: e.target.value })} />
              <label className="f">Notes</label>
              <textarea rows={6} defaultValue={ep.notes} onBlur={(e) => save({ notes: e.target.value })} />
            </>
          )}
          {view === "script" && (
            <>
              <label className="f">Script style</label>
              <select defaultValue={ep.kind ?? ""} onChange={(e) => save({ kind: e.target.value || null })}>
                <option value="">Choose…</option>
                <option>Engaging</option><option>Educational</option><option>Conversational</option>
              </select>
              <label className="f">Narration ([brackets] stay off the teleprompter)</label>
              <textarea rows={24} defaultValue={ep.script} onBlur={(e) => save({ script: e.target.value })} />
            </>
          )}
          {view === "record" && (
            <>
              <Teleprompter episodeId={ep.id} script={ep.script} />
              <h3>Takes</h3>
              {assets.filter((a) => a.kind === "take").map((a) => (
                <div key={a.id} className="run">
                  <b>{a.fileName}</b> {a.id === ep.data.chosenTakeId && <span className="muted">· using this</span>}
                  <audio controls preload="none" src={a.url} style={{ width: "100%" }} />
                  {a.id !== ep.data.chosenTakeId && <button className="btn ghost" onClick={() => setData({ chosenTakeId: a.id })}>Use this take</button>}
                </div>
              ))}
            </>
          )}
          {view === "animate" && (
            <>
              <div className="media">{video ? <><video controls src={video.url} poster={thumb?.url ?? video.posterUrl ?? undefined} /><a className="muted" href={video.originalUrl}>Download full quality</a></> : <p className="muted">No video yet. Pick a style and run it, or ask in the chat.</p>}</div>
              <label className="f">Review notes</label>
              <textarea rows={5} defaultValue={ep.data.review?.notes ?? ""} onBlur={(e) => setData({ review: { ...ep.data.review, notes: e.target.value } })} />
            </>
          )}
          {view === "package" && (
            <>
              <div className="media" style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
                {video ? <video controls src={video.url} poster={video.posterUrl ?? undefined} /> : <p className="muted">No video yet</p>}
                {thumb ? <img src={thumb.url} alt="Thumbnail" /> : <p className="muted">No thumbnail yet</p>}
              </div>
              <label className="f">Title</label>
              <input type="text" defaultValue={ep.data.pkg?.title ?? ""} onBlur={(e) => setData({ pkg: { ...ep.data.pkg, title: e.target.value } })} />
              {!!ep.data.pkg?.titles?.length && (
                <p className="muted">Suggested: {ep.data.pkg.titles.map((t) => <button key={t} className="btn ghost" style={{ margin: 4 }} onClick={() => setData({ pkg: { ...ep.data.pkg, title: t } })}>{t}</button>)}</p>
              )}
              <label className="f">Description</label>
              <textarea rows={14} defaultValue={ep.data.pkg?.description ?? ""} onBlur={(e) => setData({ pkg: { ...ep.data.pkg, description: e.target.value } })} />
              <label className="f">Tags</label>
              <input type="text" defaultValue={ep.data.pkg?.tags ?? ""} onBlur={(e) => setData({ pkg: { ...ep.data.pkg, tags: e.target.value } })} />
              <h3>Shorts</h3>
              <div className="shorts">
                {shorts.map((a, i) => {
                  const meta = ep.data.shorts?.[i] ?? { title: "", caption: "" };
                  const setShort = (k: "title" | "caption", v: string) => {
                    const list = [...(ep.data.shorts ?? [])];
                    list[i] = { ...meta, [k]: v, assetId: a.id };
                    setData({ shorts: list });
                  };
                  return (
                    <div key={a.id} className="box">
                      <video controls src={a.url} poster={a.posterUrl ?? undefined} style={{ width: "100%", aspectRatio: "9/16", background: "#000", borderRadius: 10 }} />
                      <label className="f">Title</label>
                      <input type="text" defaultValue={meta.title} onBlur={(e) => setShort("title", e.target.value)} />
                      <label className="f">Caption</label>
                      <textarea rows={5} defaultValue={meta.caption} onBlur={(e) => setShort("caption", e.target.value)} />
                    </div>
                  );
                })}
              </div>
            </>
          )}
          {view === "posted" && (
            <>
              <label className="f">YouTube link</label>
              <input type="text" defaultValue={ep.data.post?.youtubeUrl ?? ""} onBlur={(e) => setData({ post: { ...ep.data.post, youtubeUrl: e.target.value } })} />
            </>
          )}
        </section>
        <aside style={{ display: "grid", gap: 14, alignContent: "start" }}>
          <ChatPanel episodeId={ep.id} conversations={props.conversations} skills={props.skills.map(({ name, label }) => ({ name, label }))} defaultModel={props.defaultModel} />
          <SkillRunner episodeId={ep.id} skills={stageSkills} providers={props.providers} defaultModel={props.defaultModel} />
          {ep.stage === view && view !== "posted" && (
            <button className="btn ghost" onClick={() => {
              const next = STAGE_INFO[STAGE_INFO.findIndex((s) => s.k === view) + 1];
              if (next) start(async () => { await moveEpisode(ep.id, next.k); setView(next.k); });
            }}>
              Done → {STAGE_INFO[STAGE_INFO.findIndex((s) => s.k === view) + 1]?.n}
            </button>
          )}
          <Runs initial={props.runs} />
        </aside>
      </div>
    </>
  );
}

/** Pick one of your skills for this step, a model, and run it. */
function SkillRunner({ episodeId, skills, providers, defaultModel }: { episodeId: string; skills: SkillInfo[]; providers: string[]; defaultModel: string }) {
  const [skill, setSkill] = useState(skills[0]?.name ?? "");
  const [model, setModel] = useState(defaultModel);
  const [notes, setNotes] = useState("");
  const [busy, start] = useTransition();
  const skillKey = skills.map((s) => s.name).join(",");
  // Reset the choice only when the step's skill list actually changes, not on every render.
  useEffect(() => { setSkill(skills[0]?.name ?? ""); }, [skillKey]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!skills.length) return <div className="box"><h4>Your skills</h4><p className="muted">No skill is set for this step.</p></div>;
  return (
    <div className="box">
      <h4>Run one of your skills</h4>
      <select value={skill} onChange={(e) => setSkill(e.target.value)}>
        {skills.map((s) => <option key={s.name} value={s.name}>{s.label}</option>)}
      </select>
      <label className="f">Model (provider:model-id)</label>
      <input type="text" value={model} onChange={(e) => setModel(e.target.value)} list="providers" />
      <datalist id="providers">{providers.map((p) => <option key={p} value={`${p}:`} />)}</datalist>
      <label className="f">Notes for this run</label>
      <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. keep it under 3 minutes" />
      <p style={{ marginBottom: 0 }}>
        <button className="btn" disabled={busy || !skill} onClick={() => start(async () => { await runSkillAction(episodeId, skill, notes, model); setNotes(""); })}>
          {busy ? "Queuing…" : "Run"}
        </button>
      </p>
    </div>
  );
}

/** Live log of skill runs; polls the active ones. */
function Runs({ initial }: { initial: SkillRun[] }) {
  const [runs, setRuns] = useState(initial);
  useEffect(() => { setRuns(initial); }, [initial]);
  useEffect(() => {
    const active = runs.filter((r) => r.status === "queued" || r.status === "running");
    if (!active.length) return;
    const t = setTimeout(async () => {
      const fresh = await Promise.all(active.map((r) => fetch(`/api/runs/${r.id}`).then((x) => x.json() as Promise<SkillRun>)));
      setRuns((cur) => cur.map((r) => fresh.find((f) => f.id === r.id) ?? r));
    }, 3000);
    return () => clearTimeout(t);
  }, [runs]);
  if (!runs.length) return null;
  return (
    <div className="box">
      <h4>Runs</h4>
      {runs.map((r) => (
        <details key={r.id} className="run" open={r.status === "running"}>
          <summary><b>{r.skill}</b> · {r.status} <span className="muted">· {r.model}</span></summary>
          {r.summary && <p>{r.summary}</p>}
          {r.error && <p style={{ color: "var(--record)" }}>{r.error}</p>}
          <pre>{r.log.slice(-40).map((e) => `[${e.type}] ${e.text}`).join("\n")}</pre>
        </details>
      ))}
    </div>
  );
}
