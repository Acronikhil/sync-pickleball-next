"use client";

import { useEffect, useRef, useState } from "react";
import { buildProgress, siteHistory, type BuildProgress, type SiteChange } from "@/lib/site-history";

const STEPS: { stage: BuildProgress["stage"]; label: string }[] = [
  { stage: "saved", label: "Saved" },
  { stage: "building", label: "Building" },
  { stage: "deploying", label: "Going live" },
  { stage: "live", label: "Live" },
];
const ORDER = ["saved", "building", "deploying", "live"];

/**
 * Follows a publish until it's on the live site: saved, building, going
 * live, live. Checks every few seconds and stops when it's live (confirmed
 * by the live site itself, not just the build finishing), fails, or after
 * ten minutes.
 */
export function PublishProgress({
  sha,
  onClose,
  onStage,
}: {
  sha: string;
  onClose: () => void;
  /** Told each new stage, so the editor's status pill can match. */
  onStage?: (stage: BuildProgress["stage"]) => void;
}) {
  const [p, setP] = useState<BuildProgress>({ stage: "saved", percent: 5, note: "Saved. Waiting for the build to start…" });
  const [seconds, setSeconds] = useState(0);
  const started = useRef(Date.now());

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    async function check() {
      if (stop) return;
      try {
        const next = await buildProgress(sha, window.location.origin);
        // Never go backwards (the build's step count can jump around).
        setP((was) => (next.stage === "failed" || next.percent >= was.percent ? next : { ...next, percent: was.percent }));
        if (next.stage === "live" || next.stage === "failed") return;
      } catch {
        // A blip; keep going.
      }
      if (Date.now() - started.current > 10 * 60_000) {
        setP((was) => ({ ...was, note: "This is taking longer than usual. Refresh the site in a few minutes." }));
        return;
      }
      timer = setTimeout(check, 5000);
    }
    void check();
    const tick = setInterval(() => setSeconds(Math.round((Date.now() - started.current) / 1000)), 1000);
    return () => {
      stop = true;
      clearTimeout(timer);
      clearInterval(tick);
    };
  }, [sha]);

  useEffect(() => onStage?.(p.stage), [p.stage, onStage]);

  const done = p.stage === "live";
  const failed = p.stage === "failed";
  const at = ORDER.indexOf(p.stage);

  return (
    <div className={`a-progress ${done ? "is-done" : ""} ${failed ? "is-failed" : ""}`} role="status" aria-live="polite">
      <div className="a-progress-head">
        <strong>{done ? "Your changes are live" : failed ? "Not published" : "Publishing to the live site"}</strong>
        <span className="a-progress-time">{done || failed ? "" : `${seconds}s`}</span>
        {(done || failed) && (
          <button type="button" className="a-btn a-btn-quiet a-btn-sm" onClick={onClose}>
            Close
          </button>
        )}
      </div>
      <div
        className="a-progress-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={p.percent}
        aria-label="Publishing progress"
      >
        <div className="a-progress-fill" style={{ width: `${p.percent}%` }} />
      </div>
      <ol className="a-progress-steps">
        {STEPS.map((s, i) => (
          <li key={s.stage} className={failed ? "" : i < at || done ? "is-done" : i === at ? "is-now" : ""}>
            {s.label}
          </li>
        ))}
      </ol>
      <p className="a-hint">
        {p.note}
        {done && (
          <>
            {" "}
            <a href="/" target="_blank" rel="noopener noreferrer">
              Open the site
            </a>
          </>
        )}
      </p>
    </div>
  );
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

/** Who changed the website, when, and what: the latest publishes. */
export function SiteHistory({ refreshKey }: { refreshKey: number }) {
  const [list, setList] = useState<SiteChange[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    let stop = false;
    siteHistory(20)
      .then((l) => !stop && setList(l))
      .catch((e: Error) => !stop && setError(e.message));
    return () => {
      stop = true;
    };
  }, [refreshKey]);

  if (error) return <p className="a-hint">{error}</p>;
  if (!list) return <p className="a-hint">Loading the history…</p>;
  return (
    <ul className="a-history">
      {list.map((c) => (
        <li key={c.sha}>
          <button type="button" className="a-history-row" onClick={() => setOpen(open === c.sha ? null : c.sha)} aria-expanded={open === c.sha}>
            <span className="a-history-what">{c.summary}</span>
            <span className="a-history-meta">
              {c.by ?? "Before names were recorded"} · {when(c.at)}
            </span>
          </button>
          {open === c.sha && c.details.length > 0 && (
            <ul className="a-history-details">
              {c.details.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
