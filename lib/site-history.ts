import { siteConfig } from "@/site.config";

/**
 * The website's change history: every publish from the editor is a commit
 * to the site's content, and since the publish worker started signing them,
 * each one says who published it ("Published-by:", taken from the verified
 * Google sign-in, not typed by the editor) and what changed. The repository
 * is public, so this reads GitHub's public API with no token.
 */
export interface SiteChange {
  sha: string;
  at: string;
  /** "Changed the hero heading, 2 photos". */
  summary: string;
  /** One line per change, when the publish listed them. */
  details: string[];
  /** The email that published it; null for publishes from before this was recorded. */
  by: string | null;
}

const API = "https://api.github.com";

export function parseChange(sha: string, at: string, message: string): SiteChange {
  const lines = message.split("\n").map((l) => l.trim());
  const byLine = lines.find((l) => /^published-by:/i.test(l));
  const by = byLine ? byLine.replace(/^published-by:\s*/i, "").trim() || null : null;
  const first = lines[0] ?? "";
  const summary = first.replace(/^site update:\s*/i, "") || "Website update";
  const details = lines.slice(1).filter((l) => l.startsWith("- ")).map((l) => l.slice(2));
  return {
    sha,
    at,
    summary: /^update site content via admin/i.test(first) ? "Website update" + first.replace(/^update site content via admin/i, "") : summary,
    details,
    by,
  };
}

/**
 * Whether a commit came from the website editor. Publishes from the editor
 * start with "Site update:" and the publish worker signs them with a
 * "Published-by:" line, which a commit pushed by hand doesn't have. Older
 * publishes, from before the signing, start with "Update site content via
 * admin". Anything else touching the content file was pushed straight to
 * GitHub and is left out of the history.
 */
export function isEditorPublish(message: string): boolean {
  const first = message.split("\n")[0]?.trim() ?? "";
  if (/^update site content via admin/i.test(first)) return true;
  return /^site update:/i.test(first) && /^published-by:/im.test(message);
}

/** The latest publishes from the editor, newest first. */
export async function siteHistory(perPage = 30): Promise<SiteChange[]> {
  const { owner, name } = siteConfig.repo;
  // Ask for more than needed, since commits pushed from GitHub are dropped.
  const url = `${API}/repos/${owner}/${name}/commits?path=${encodeURIComponent(siteConfig.contentPath)}&sha=${siteConfig.repo.branch ?? "main"}&per_page=100`;
  const res = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
  if (!res.ok) throw new Error(res.status === 403 ? "GitHub is busy. Try again in a few minutes." : "Couldn't load the history.");
  const commits = (await res.json()) as { sha: string; commit: { message: string; committer: { date: string } } }[];
  return commits
    .filter((c) => isEditorPublish(c.commit.message))
    .slice(0, perPage)
    .map((c) => parseChange(c.sha, c.commit.committer.date, c.commit.message));
}

/** Where a publish is on its way to the live site. */
export type Stage = "saved" | "building" | "deploying" | "live" | "failed";

export interface BuildProgress {
  stage: Stage;
  /** 0 to 100, for the progress bar. */
  percent: number;
  /** What's happening now, in a few words. */
  note: string;
}

interface Job {
  name: string;
  status: string;
  conclusion: string | null;
  steps?: { status: string; conclusion: string | null }[];
}

/**
 * Checks once how far a publish has got: the build on GitHub (its steps, for
 * the bar) and then whether the live site already serves it.
 */
export async function buildProgress(sha: string, liveUrl: string): Promise<BuildProgress> {
  if (await isLive(sha, liveUrl)) return { stage: "live", percent: 100, note: "Your changes are live." };
  const { owner, name } = siteConfig.repo;
  const runs = await fetch(`${API}/repos/${owner}/${name}/actions/runs?head_sha=${sha}&per_page=5`).then((r) => (r.ok ? r.json() : null));
  const run = runs?.workflow_runs?.find((r: { path?: string }) => r.path?.includes("deploy")) ?? runs?.workflow_runs?.[0];
  if (!run) return { stage: "saved", percent: 8, note: "Saved. Waiting for the build to start…" };
  if (run.status === "completed" && run.conclusion !== "success") {
    return { stage: "failed", percent: 100, note: run.conclusion === "cancelled" ? "A newer publish replaced this one." : "The build failed. Nothing changed on the live site." };
  }
  const jobs = await fetch(run.jobs_url).then((r) => (r.ok ? r.json() : null));
  const list: Job[] = jobs?.jobs ?? [];
  const build = list.find((j) => j.name === "build");
  const deploy = list.find((j) => j.name === "deploy");
  if (deploy && deploy.status !== "queued") {
    return { stage: "deploying", percent: deploy.status === "completed" ? 96 : 88, note: "Putting it on the live site…" };
  }
  const steps = build?.steps ?? [];
  const done = steps.filter((s) => s.status === "completed").length;
  const share = steps.length ? done / steps.length : 0;
  return { stage: "building", percent: Math.round(12 + share * 72), note: "Building the site…" };
}

/** Whether the live site already serves this publish (the build writes version.json). */
async function isLive(sha: string, liveUrl: string): Promise<boolean> {
  try {
    const res = await fetch(`${liveUrl.replace(/\/$/, "")}/version.json?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return false;
    const v = (await res.json()) as { sha?: string };
    return v.sha === sha;
  } catch {
    return false;
  }
}
