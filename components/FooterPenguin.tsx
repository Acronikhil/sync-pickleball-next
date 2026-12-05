"use client";

import { useEffect, useRef, useState } from "react";
import type { ThemeSpec } from "@/lib/themes";
import { festivalPose, poseSrc, POSE_WIDTH, type Pose } from "@/lib/dinky/poses";
import { festivalHat, type Hat } from "@/lib/dinky/hats";
import { DinkyHat } from "./dinky/DinkyHat";

/**
 * What the footer Dinky is up to. Left alone he runs through his quiet
 * routine, one stage after another: a game with his paddle, a smoothie, a
 * look around, then he sits, gets drowsy and falls asleep on the "sync".
 * Any sign of life wakes him with a stretch.
 */
type Stage =
  | "stand" | "wave" | "cheer"
  | "play" | "sip" | "lookleft" | "lookright" | "sit" | "rest" | "sleep" | "wake";

/** The routine, in order, with how long each stage lasts (sleep lasts until woken). */
const ROUTINE: [Stage, number][] = [
  ["play", 6400],
  ["sip", 4800],
  ["lookleft", 1900],
  ["lookright", 1900],
  ["stand", 900],
  ["sit", 3200],
  ["rest", 3600],
  ["sleep", 0],
];
/** Nobody's moved for this long and he starts his routine. */
const START_AFTER = 5000;
/** He only settles down (sit, rest, sleep) once things have been quiet this long. */
const QUIET_FOR = 4000;
/** One stage blends into the next over this long (as .dinky-pic-in in globals.css). */
const BLEND_MS = 560;
/** Stages where he's sitting or lying down: activity gets him up with a stretch. */
const SETTLED: Stage[] = ["sit", "rest", "sleep"];

/**
 * The penguin perched on the footer's "sync". He pops up and waves when the
 * footer scrolls into view, waves back on hover, and on a click hops, says
 * something and tosses a pickleball. Left alone he goes through his routine
 * (above) and ends up asleep on the letters.
 *
 * Marked `data-footer-penguin` so the corner penguin can step aside while
 * this one is on screen.
 */
export function FooterPenguin({
  name,
  outfit,
  onSnow = false,
  className = "",
}: {
  name: string;
  outfit: ThemeSpec["outfit"];
  /** A snow mound sits on the letter in front of his feet: he sits and sleeps on top of it. */
  onSnow?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [arrived, setArrived] = useState(false);
  const [stage, setStage] = useState<Stage>("stand");
  const [line, setLine] = useState<string | null>(null);
  const [tosses, setTosses] = useState<number[]>([]);
  const lineIndex = useRef(0);
  const stageRef = useRef<Stage>("stand");
  const timer = useRef(0);
  const lastActivity = useRef(Date.now());
  const onScreen = useRef(false);

  const standing: Pose = festivalPose(outfit) ?? "idle";
  const poseFor: Record<Stage, Pose> = {
    stand: standing,
    wave: "wave",
    cheer: "excited",
    play: "paddle",
    sip: "sip",
    lookleft: "lookleft",
    lookright: "lookright",
    sit: "sit",
    rest: "rest",
    sleep: "sleep",
    wake: "wake",
  };
  const pose = poseFor[stage];

  const lines = [
    `Hi, I'm ${name}!`,
    "Fancy a game?",
    "See you on court!",
    "Nice dink!",
    "Coffee after? 🧋",
    "Serve's yours!",
  ];

  function go(next: Stage) {
    stageRef.current = next;
    setStage(next);
  }

  /** Back on his feet, and the routine starts again after a quiet spell. */
  function standAndWait(delay = START_AFTER) {
    window.clearTimeout(timer.current);
    if (stageRef.current !== "stand") go("stand");
    timer.current = window.setTimeout(() => runRoutine(0), delay);
  }

  function runRoutine(step: number) {
    window.clearTimeout(timer.current);
    if (!onScreen.current || document.hidden) return standAndWait();
    // Someone's around: finish this little act, but don't sit down yet.
    const [next, ms] = ROUTINE[step];
    if (SETTLED.includes(next) && Date.now() - lastActivity.current < QUIET_FOR) return standAndWait(QUIET_FOR);
    go(next);
    if (ms) timer.current = window.setTimeout(() => runRoutine(step + 1), ms);
  }

  /** A short act (wave, cheer, stretch), then back to standing. */
  function act(next: Stage, ms: number, then: Stage = "stand") {
    window.clearTimeout(timer.current);
    go(next);
    timer.current = window.setTimeout(() => {
      if (then === "wave") return act("wave", 1300);
      standAndWait();
    }, ms);
  }

  // Pop up and wave the first time the footer comes into view; afterwards,
  // only run the routine while he's on screen.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let first = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        onScreen.current = entry.isIntersecting;
        if (!entry.isIntersecting) return;
        if (first) {
          first = false;
          setArrived(true);
          if (!reducedMotion()) act("wave", 2200);
        } else if (!reducedMotion() && stageRef.current === "stand") {
          standAndWait();
        }
      },
      { threshold: 0.6 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Any sign of life: a sitting or sleeping Dinky gets up with a stretch,
  // and the quiet clock starts again.
  useEffect(() => {
    if (!arrived || reducedMotion()) return;
    let last = 0;
    const onActivity = () => {
      lastActivity.current = Date.now();
      const now = stageRef.current;
      if (SETTLED.includes(now)) {
        act("wake", now === "sleep" ? 1500 : 900, now === "sleep" ? "wave" : "stand");
        return;
      }
      // Moves fire a lot; restarting the wait once a second is plenty.
      if (now === "stand" && lastActivity.current - last > 1000) {
        last = lastActivity.current;
        standAndWait();
      }
    };
    const events = ["pointermove", "pointerdown", "keydown", "scroll", "wheel", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, onActivity));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrived]);

  function play() {
    lastActivity.current = Date.now();
    act("cheer", 1600);
    setLine(lines[lineIndex.current % lines.length]);
    lineIndex.current += 1;
    window.setTimeout(() => setLine(null), 2200);
    // Toss a ball; each one cleans itself up after its arc.
    const id = Date.now();
    setTosses((all) => [...all, id]);
    window.setTimeout(() => setTosses((all) => all.filter((t) => t !== id)), 1300);
  }

  return (
    <button
      ref={ref}
      type="button"
      data-footer-penguin
      onClick={play}
      onPointerEnter={() => {
        if (stageRef.current === "stand") act("wave", 1400);
      }}
      aria-label={`Play with ${name} the penguin`}
      className={`footer-penguin group cursor-pointer border-0 bg-transparent p-0 ${arrived ? "is-arrived" : ""} ${className}`}
    >
      <span className="footer-penguin-body block">
        <FooterPose pose={pose} stage={stage} hat={festivalHat(outfit)} onSnow={onSnow} />
      </span>

      {line && (
        <span
          key={line}
          role="status"
          className="footer-penguin-line absolute bottom-[92%] right-[55%] whitespace-nowrap rounded-2xl rounded-br-sm bg-cream px-3.5 py-2 font-display text-[clamp(0.7rem,1.3vw,0.9rem)] font-bold text-night shadow-xl shadow-black/40"
        >
          {line}
        </span>
      )}

      {tosses.map((id) => (
        <span key={id} className="footer-penguin-ball absolute left-[8%] top-[45%] size-[16%]" aria-hidden="true">
          <svg viewBox="0 0 20 20" className="size-full">
            <circle cx="10" cy="10" r="9.5" fill="#d8f65a" />
            <circle cx="7" cy="7" r="1.4" fill="#7f9a12" />
            <circle cx="13" cy="8" r="1.4" fill="#7f9a12" />
            <circle cx="9" cy="13" r="1.4" fill="#7f9a12" />
          </svg>
        </span>
      ))}
    </button>
  );
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * The pictures, blended: the last pose eases out underneath while the new one
 * settles in. The stage drives the motion (see "Footer Dinky" in globals.css):
 * how he moves into it (sits down, lies down, stretches) and his little loop
 * while he's in it (breathing, sipping, snoozing).
 */
function FooterPose({ pose, stage, hat, onSnow }: { pose: Pose; stage: Stage; hat: Hat | null; onSnow: boolean }) {
  const [shown, setShown] = useState<{ now: Pose; before: Pose | null }>({ now: pose, before: null });
  useEffect(() => {
    if (pose === shown.now) return;
    setShown({ now: pose, before: shown.now });
    const t = window.setTimeout(() => setShown((s) => ({ ...s, before: null })), BLEND_MS);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pose]);

  // Load the routine's pictures once the page has settled, so each stage
  // appears the moment it starts.
  useEffect(() => {
    const t = window.setTimeout(
      () => (["paddle", "sip", "lookleft", "lookright", "sit", "rest", "sleep", "wake", "wave", "excited"] as Pose[]).forEach(
        (p) => (new Image().src = poseSrc(p))
      ),
      2500
    );
    return () => window.clearTimeout(t);
  }, []);

  const pic = (p: Pose, cls: string, key: string) => {
    // Wider pictures (lying down) stay centred on the same spot.
    const w = ((POSE_WIDTH[p] ?? 401) / 401) * 100;
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        key={key}
        src={poseSrc(p)}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={`fd-pic ${cls}`}
        style={{ width: `${w}%`, left: `${(100 - w) / 2}%` }}
      />
    );
  };

  return (
    <span className="fd" data-stage={stage} data-on-snow={onSnow ? "true" : undefined}>
      <span className="fd-rig">
        <span className="fd-body">
          {shown.before && pic(shown.before, "dinky-pic-out", `b-${shown.before}`)}
          {pic(shown.now, shown.before ? "dinky-pic-in" : "", shown.now)}
          <DinkyHat hat={hat} pose={shown.now} />
        </span>
        {shown.now === "paddle" && (
          <span className={`dinky-ball-wrap ${shown.before ? "dinky-ball-fade-in" : ""}`} aria-hidden="true">
            <span className="dinky-trick-ball" />
          </span>
        )}
      </span>
      {stage === "sleep" && (
        <span className="fd-zzz" aria-hidden="true">
          <span style={{ animationDelay: "0.6s" }}>z</span>
          <span style={{ animationDelay: "1.6s" }}>z</span>
          <span style={{ animationDelay: "2.6s" }}>Z</span>
        </span>
      )}
    </span>
  );
}
