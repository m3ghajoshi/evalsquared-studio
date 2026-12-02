/**
 * Client for the render sandbox (sandbox/server.py): a locked-down container
 * with ffmpeg, Python and Node where a skill's code runs. One working folder
 * per run.
 */
const base = () => process.env.SANDBOX_URL ?? "http://localhost:8787";
const headers = () => ({ "x-sandbox-token": process.env.SANDBOX_TOKEN ?? "" });

export type ExecResult = { code: number; stdout: string; stderr: string; timedOut: boolean };

export async function sandboxExec(runId: string, command: string, timeoutSec = 600): Promise<ExecResult> {
  const res = await fetch(`${base()}/runs/${runId}/exec`, {
    method: "POST",
    headers: { ...headers(), "content-type": "application/json" },
    body: JSON.stringify({ command, timeout: timeoutSec }),
  });
  if (!res.ok) throw new Error(`sandbox exec failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as ExecResult;
}

export async function sandboxPut(runId: string, path: string, bytes: Uint8Array) {
  const res = await fetch(`${base()}/runs/${runId}/files?path=${encodeURIComponent(path)}`, {
    method: "PUT",
    headers: headers(),
    body: Buffer.from(bytes),
  });
  if (!res.ok) throw new Error(`sandbox put failed: ${res.status}`);
}

export async function sandboxGet(runId: string, path: string): Promise<Uint8Array> {
  const res = await fetch(`${base()}/runs/${runId}/files?path=${encodeURIComponent(path)}`, { headers: headers() });
  if (!res.ok) throw new Error(`sandbox get failed: ${res.status} ${path}`);
  return new Uint8Array(await res.arrayBuffer());
}

export async function sandboxCleanup(runId: string) {
  await fetch(`${base()}/runs/${runId}`, { method: "DELETE", headers: headers() }).catch(() => {});
}
