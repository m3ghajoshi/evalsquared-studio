import { listEpisodes } from "@studio/core";
import { requireUser } from "@/auth";
import Board from "@/components/Board";
import { importStudioAction, newEpisode } from "./actions";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await requireUser();
  const episodes = await listEpisodes(user.id);
  return (
    <>
      <header className="top">
        <h1>EvalSquared Studio</h1>
        <span className="muted">{episodes.filter((e) => e.stage !== "posted").length} in progress</span>
        <span className="sp" />
        {!episodes.some((e) => e.data?.importedFrom) && (
          <form action={importStudioAction}>
            <button className="btn ghost">Import from Studio</button>
          </form>
        )}
        <form action={newEpisode}>
          <input type="text" name="title" placeholder="New idea…" aria-label="New idea" />
          <button className="btn">Add</button>
        </form>
      </header>
      <Board episodes={episodes.map(({ id, title, stage, kind, script }) => ({ id, title, stage, kind, hasScript: !!script.trim() }))} />
    </>
  );
}
