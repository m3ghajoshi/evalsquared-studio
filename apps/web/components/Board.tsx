"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import type { Stage } from "@studio/core";
import { moveEpisode } from "@/app/actions";
import { STAGE_INFO } from "./stages";

type Card = { id: string; title: string; stage: Stage; kind: string | null; hasScript: boolean };

export default function Board({ episodes }: { episodes: Card[] }) {
  const [cards, move] = useOptimistic(episodes, (cur, m: { id: string; stage: Stage }) => cur.map((c) => (c.id === m.id ? { ...c, stage: m.stage } : c)));
  const [, start] = useTransition();
  return (
    <main className="board">
      {STAGE_INFO.map((s) => {
        const items = cards.filter((c) => c.stage === s.k);
        return (
          <section
            key={s.k}
            className="col"
            style={{ ["--c" as string]: s.c }}
            onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add("over"); }}
            onDragLeave={(e) => e.currentTarget.classList.remove("over")}
            onDrop={(e) => {
              e.currentTarget.classList.remove("over");
              const id = e.dataTransfer.getData("text/plain");
              if (id) start(async () => { move({ id, stage: s.k }); await moveEpisode(id, s.k); });
            }}
          >
            <h2 className="stn"><i>{items.length || ""}</i>{s.n}</h2>
            {items.map((c) => (
              <Link key={c.id} href={`/episodes/${c.id}`} className="card" draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}>
                <b>{c.title}</b>
                <small>{[c.kind, c.hasScript ? "✓ script" : null].filter(Boolean).join(" · ")}</small>
              </Link>
            ))}
          </section>
        );
      })}
    </main>
  );
}
