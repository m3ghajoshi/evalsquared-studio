"use client";

import { useEffect, useRef, useState } from "react";
import { finishTakeUpload, startUpload } from "@/app/actions";

/**
 * Teleprompter + recorder. On a real website the microphone works normally,
 * so the take uploads straight to storage when you keep it.
 */
export default function Teleprompter({ episodeId, script }: { episodeId: string; script: string }) {
  const words = script.replace(/\[[^\]]*\]/g, " ").split(/\s+/).filter(Boolean);
  const [open, setOpen] = useState(false);
  const [wpm, setWpm] = useState(150);
  const [size, setSize] = useState(64);
  const [playing, setPlaying] = useState(false);
  const [rec, setRec] = useState<"off" | "on" | "review" | "saving">("off");
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState("");
  const textRef = useRef<HTMLDivElement>(null);
  const pos = useRef(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const started = useRef(0);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now(), raf = 0;
    const tick = (t: number) => {
      const el = textRef.current;
      if (el) {
        const pxPerWord = el.scrollHeight / Math.max(1, words.length);
        pos.current += ((t - last) / 1000) * (wpm / 60) * pxPerWord;
        el.style.transform = `translateY(${window.innerHeight * 0.36 - pos.current}px)`;
      }
      last = t;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, wpm, words.length]);

  async function startRecording() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const mr = new MediaRecorder(stream, { audioBitsPerSecond: 128000 });
      chunks.current = [];
      mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      mr.onstop = () => { stream.getTracks().forEach((t) => t.stop()); setBlob(new Blob(chunks.current, { type: mr.mimeType })); setRec("review"); };
      mr.start(1000);
      recorder.current = mr;
      started.current = Date.now();
      pos.current = 0;
      setRec("on");
      setPlaying(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function keep() {
    if (!blob) return;
    setRec("saving");
    const ext = blob.type.includes("mp4") ? "m4a" : "webm";
    const name = `take-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.${ext}`;
    const { key, url } = await startUpload(episodeId, name, blob.type);
    const put = await fetch(url, { method: "PUT", body: blob, headers: { "content-type": blob.type } });
    if (!put.ok) { setError(`Upload failed (${put.status})`); setRec("review"); return; }
    await finishTakeUpload(episodeId, key, name, blob.type, blob.size, (Date.now() - started.current) / 1000);
    setBlob(null); setRec("off"); setOpen(false);
  }

  if (!open)
    return (
      <p>
        <button className="btn red" disabled={!words.length} onClick={() => setOpen(true)}>● Record with teleprompter</button>
        {!words.length && <span className="muted"> Add the script first.</span>}
      </p>
    );

  return (
    <div className="prompter">
      <div className="line" />
      <div ref={textRef} className="text" style={{ fontSize: size, transform: "translateY(36vh)" }}>
        {script.replace(/\[[^\]]*\]/g, "").split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
      </div>
      <div className="bar">
        {rec === "off" && <button className="btn red" onClick={startRecording}>● Start recording</button>}
        {rec === "on" && <button className="btn red" onClick={() => { setPlaying(false); recorder.current?.stop(); }}>■ Stop</button>}
        {rec === "review" && blob && (
          <>
            <audio controls src={URL.createObjectURL(blob)} />
            <button className="btn" onClick={keep}>Keep take</button>
            <button className="btn ghost" style={{ color: "#fff" }} onClick={() => { setBlob(null); setRec("off"); pos.current = 0; }}>Redo</button>
          </>
        )}
        {rec === "saving" && <span>Saving…</span>}
        <button className="btn ghost" style={{ color: "#fff" }} onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Scroll"}</button>
        <label style={{ fontSize: 12 }}>{wpm} wpm <input type="range" min={80} max={240} value={wpm} onChange={(e) => setWpm(+e.target.value)} /></label>
        <label style={{ fontSize: 12 }}>{size}px <input type="range" min={32} max={120} value={size} onChange={(e) => setSize(+e.target.value)} /></label>
        <button className="btn ghost" style={{ color: "#fff" }} onClick={() => { recorder.current?.state === "recording" && recorder.current.stop(); setPlaying(false); setOpen(false); }}>✕</button>
        {error && <span style={{ color: "#f88" }}>{error}</span>}
      </div>
    </div>
  );
}
