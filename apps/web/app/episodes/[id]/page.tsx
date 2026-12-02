import Link from "next/link";
import { notFound } from "next/navigation";
import { availableProviders, getEpisode, listAssets, listRuns, loadSkills, storage } from "@studio/core";
import { requireUser } from "@/auth";
import EpisodeView from "@/components/EpisodeView";

export const dynamic = "force-dynamic";

export default async function EpisodePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const ep = await getEpisode(id, user.id);
  if (!ep) notFound();
  const [assets, runs] = await Promise.all([listAssets(id), listRuns(id)]);
  const withUrls = await Promise.all(assets.map(async (a) => ({ ...a, url: await storage.downloadUrl(a.storageKey) })));
  const skills = loadSkills().map(({ name, label, stage, description, needsSandbox }) => ({ name, label: label ?? name, stage: stage ?? null, description, needsSandbox }));
  return (
    <main className="sheet">
      <Link href="/" className="muted">← Board</Link>
      <EpisodeView
        episode={JSON.parse(JSON.stringify(ep))}
        assets={JSON.parse(JSON.stringify(withUrls))}
        runs={JSON.parse(JSON.stringify(runs))}
        skills={skills}
        providers={availableProviders()}
        defaultModel={process.env.DEFAULT_MODEL ?? "anthropic:claude-opus-5-5"}
      />
    </main>
  );
}
