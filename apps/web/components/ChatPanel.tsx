"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Conversation, Part } from "@studio/core";

type SkillOpt = { name: string; label: string };
type Line = { role: "user" | "assistant" | "activity"; text: string };

/** Turn stored neutral messages into chat lines (text + a short note per tool used). */
function toLines(messages: { role: "user" | "assistant"; parts: Part[] }[]): Line[] {
  const out: Line[] = [];
  for (const m of messages)
    for (const p of m.parts) {
      if (p.type === "text" && p.text.trim()) out.push({ role: m.role, text: p.text });
      else if (p.type === "tool_call") out.push({ role: "activity", text: describeTool(p.name, p.input) });
    }
  return out;
}

function describeTool(name: string, input: Record<string, unknown>) {
  if (name === "get_skill") return `Loaded skill: ${String(input.name)}`;
  if (name === "update_episode") return `Updated the card: ${Object.keys((input.patch ?? {}) as object).join(", ")}`;
  if (name === "run_skill") return `Started ${String(input.skill)} on the server`;
  if (name === "get_episode") return "Read the episode";
  if (name === "list_skills") return "Looked at your skills";
  return name;
}

export default function ChatPanel({ episodeId, conversations, skills, defaultModel }: {
  episodeId: string; conversations: Conversation[]; skills: SkillOpt[]; defaultModel: string;
}) {
  const router = useRouter();
  const [convoId, setConvoId] = useState<string | null>(conversations[0]?.id ?? null);
  const [lines, setLines] = useState<Line[]>([]);
  const [text, setText] = useState("");
  const [model, setModel] = useState(conversations[0]?.model ?? defaultModel);
  const [skill, setSkill] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!convoId) { setLines([]); return; }
    fetch(`/api/chat/${convoId}?episodeId=${episodeId}`).then((r) => r.json()).then((c) => {
      if (c.messages) { setLines(toLines(c.messages)); setModel(c.model); }
    });
  }, [convoId, episodeId]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [lines]);

  async function send() {
    const msg = text.trim();
    if (!msg || busy) return;
    setText(""); setBusy(true);
    setLines((l) => [...l, { role: "user", text: msg }]);
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ episodeId, conversationId: convoId, text: msg, model, skill: convoId ? null : skill || null }),
    });
    if (!res.ok || !res.body) { setLines((l) => [...l, { role: "activity", text: `Error: ${res.status}` }]); setBusy(false); return; }
    const reader = res.body.getReader(), dec = new TextDecoder();
    let buf = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const chunks = buf.split("\n\n"); buf = chunks.pop() ?? "";
      for (const c of chunks) {
        const line = c.replace(/^data: /, "");
        if (!line) continue;
        const ev = JSON.parse(line) as { type: string; text?: string; id?: string };
        if (ev.type === "conversation" && ev.id) setConvoId((cur) => cur ?? ev.id!);
        else if (ev.type === "text" && ev.text) setLines((l) => [...l, { role: "assistant", text: ev.text! }]);
        else if (ev.type === "tool" && ev.text) {
          const [name, ...rest] = ev.text.split(" ");
          let input: Record<string, unknown> = {};
          try { input = JSON.parse(rest.join(" ")); } catch {}
          setLines((l) => [...l, { role: "activity", text: describeTool(name, input) }]);
        } else if (ev.type === "error" && ev.text) setLines((l) => [...l, { role: "activity", text: `⚠ ${ev.text}` }]);
      }
    }
    setBusy(false);
    router.refresh(); // show what the model changed on the card
  }

  return (
    <div className="box chat">
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <h4 style={{ margin: 0, flex: 1 }}>Chat</h4>
        <select value={convoId ?? ""} onChange={(e) => setConvoId(e.target.value || null)} style={{ width: "auto" }} aria-label="Conversation">
          <option value="">New chat</option>
          {conversations.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
      </div>
      {!convoId && (
        <>
          <label className="f">Start from one of your skills (optional)</label>
          <select value={skill} onChange={(e) => setSkill(e.target.value)}>
            <option value="">No skill: just chat</option>
            {skills.map((s) => <option key={s.name} value={s.name}>{s.label}</option>)}
          </select>
        </>
      )}
      <div className="msgs">
        {lines.map((l, i) => <div key={i} className={`msg ${l.role}`}>{l.text}</div>)}
        {busy && <div className="msg activity">Working…</div>}
        <div ref={end} />
      </div>
      <textarea rows={3} value={text} placeholder="e.g. Write the script in my Engaging style, under 3 minutes" onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(); } }} />
      <div style={{ display: "flex", gap: 8, marginTop: 8, alignItems: "center" }}>
        <input type="text" value={model} onChange={(e) => setModel(e.target.value)} aria-label="Model" title="provider:model-id" style={{ flex: 1, fontSize: 13 }} />
        <button className="btn" onClick={send} disabled={busy || !text.trim()}>{busy ? "…" : "Send"}</button>
      </div>
    </div>
  );
}
