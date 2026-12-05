"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dinky, type DinkyState } from "@/lib/dinky/controller";
import { festivalPose, poseSrc, type Pose } from "@/lib/dinky/poses";
import { festivalHat } from "@/lib/dinky/hats";
import { DinkyHat } from "./DinkyHat";
import type { ThemeSpec } from "@/lib/themes";

const CONFETTI = ["#d8f65a", "#b7a2f2", "#ff8a65", "#9085e9", "#f7f4ff"];
/** Coins he tosses for GIFT, in three handfuls: [sideways, how high (in coin widths), delay]. */
const COINS: [number, number, number][] = [
  [1.6, 3.2, 0.15], [2.8, 2.4, 0.22], [0.6, 3.8, 0.3],
  [2.2, 3.6, 0.95], [3.4, 2.2, 1.02], [1.0, 3.0, 1.1],
  [2.6, 3.9, 1.75], [1.4, 2.6, 1.82], [3.6, 3.0, 1.9],
];

/** Which picture each state shows. IDLE is his everyday look (see below). */
const STATE_POSE: Partial<Record<DinkyState, Pose>> = {
  EXCITED: "excited",
  SAD: "sad",
  CELEBRATE: "party",
  GIFT: "excited",
  HOVER: "amazed",
  SLEEPY: "sleepy",
  WELCOME_BACK: "wave",
};
/** How long one mood takes to blend into the next (matches globals.css). */
const POSE_CHANGE_MS = 560;
/** Loaded quietly after the page settles, so his reactions show instantly. */
const PRELOAD: Pose[] = ["excited", "sad", "party", "amazed", "sleepy", "wave"];

/** The controller's state, for React. Server render is always idle. */
export function useDinky() {
  return useSyncExternalStore(dinky.subscribe, dinky.get, dinky.get);
}

/**
 * Dinky, animated: one picture per mood (public/dinky), swapped with a quick
 * crossfade, and moved with CSS (hops, a droop, a doze) that lives in
 * globals.css under "Dinky, animated". When he's idle he does paddle tricks
 * with a ball, unless the site is dressed for a festival.
 *
 * Purely visual: what makes Dinky react (bookings, hovering Book Now,
 * inactivity, coming back) is in DinkyDirector and lib/dinky.
 */
export function DinkyMascot({
  outfit = "none",
  className = "",
  waiter,
  tagBelow = false,
  tagInline = false,
}: {
  outfit?: ThemeSpec["outfit"];
  className?: string;
  /** Café waiter: dressed for it, and what he's doing with the order pad. */
  waiter?: "arrive" | "listen" | "write";
  /** Show the "+N Dinks" tag under him (when there's no room above, like a top bar). */
  tagBelow?: boolean;
  /** Amount and reason on one line, where there's little height to spare. */
  tagInline?: boolean;
}) {
  const { state, seq, waking, look, gift } = useDinky();
  const ref = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  const everyday: Pose = waiter ? "waiter" : festivalPose(outfit) ?? "paddle";
  const pose: Pose = state === "IDLE" ? everyday : STATE_POSE[state] ?? everyday;

  // Moving from one mood to the next: the last picture stays underneath and
  // eases out while the new one settles in (see .dinky-pic-in/out), so he
  // shifts posture rather than swapping pictures.
  const [shown, setShown] = useState<{ now: Pose; before: Pose | null }>({ now: pose, before: null });
  useEffect(() => {
    if (pose === shown.now) return;
    setShown({ now: pose, before: shown.now });
    const t = window.setTimeout(() => setShown((s) => ({ ...s, before: null })), POSE_CHANGE_MS);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pose]);

  // Register so booking events know a Dinky is on screen, and pause the
  // animation while he's scrolled away or the tab is in the background.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const unregister = dinky.register(el);
    let onScreen = true;
    const update = () => setPaused(!onScreen || document.hidden);
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    const idle = window.setTimeout(() => PRELOAD.forEach((p) => (new Image().src = poseSrc(p))), 1500);
    return () => {
      unregister();
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
      window.clearTimeout(idle);
    };
  }, []);

  return (
    <div
      ref={ref}
      className={`dinky relative ${className}`}
      data-dinky={state.toLowerCase()}
      data-pose={shown.now}
      data-waking={waking ? "true" : undefined}
      data-paused={paused ? "true" : undefined}
      data-waiter={waiter}
      style={{ "--dinky-lean": `${(look.x * 1.6).toFixed(2)}deg` } as React.CSSProperties}
    >
      <div className="dinky-rig">
        <div className="dinky-body">
          {shown.before && (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={`b-${shown.before}`} src={poseSrc(shown.before)} alt="" draggable={false} className="dinky-pic dinky-pic-out" />
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={shown.now} src={poseSrc(shown.now)} alt="" draggable={false} className={`dinky-pic ${shown.before ? "dinky-pic-in" : ""}`} />
          <DinkyHat hat={festivalHat(outfit)} pose={shown.now} />
        </div>
        {(shown.now === "paddle" || shown.before === "paddle") && (
          <span
            key={shown.now === "paddle" ? "ball-in" : "ball-out"}
            className={`dinky-ball-wrap ${shown.before ? (shown.now === "paddle" ? "dinky-ball-fade-in" : "dinky-ball-fade-out") : ""}`}
            aria-hidden="true"
          >
            <span className="dinky-trick-ball" />
          </span>
        )}
      </div>

      {state === "CELEBRATE" && (
        <div key={seq} aria-hidden="true">
          {Array.from({ length: 16 }, (_, i) => {
            const angle = (i / 16) * Math.PI * 2;
            const reach = 38 + (i % 3) * 16;
            return (
              <span
                key={i}
                className="dinky-confetti"
                style={{
                  background: CONFETTI[i % CONFETTI.length],
                  animationDelay: `${(i % 4) * 0.08}s`,
                  ["--dx" as string]: `${Math.cos(angle) * reach}px`,
                  ["--dy" as string]: `${Math.sin(angle) * reach - 26}px`,
                  ["--rot" as string]: `${(i % 2 ? 1 : -1) * (200 + i * 15)}deg`,
                }}
              />
            );
          })}
        </div>
      )}

      {state === "GIFT" && gift && (
        <div key={seq} aria-hidden="true">
          {COINS.map(([dx, up, delay], i) => (
            <span
              key={i}
              className="dinky-coin"
              style={{ animationDelay: `${delay}s`, ["--dx" as string]: dx, ["--up" as string]: up }}
            />
          ))}
          <div className={`dinky-gift-tag ${tagBelow ? "dinky-gift-tag-below" : ""} ${tagInline ? "dinky-gift-tag-inline" : ""}`}>
            <span className="dinky-gift-amount">+{gift.amount} Dinks</span>
            <span className="dinky-gift-label">{gift.label}</span>
          </div>
        </div>
      )}

      {state === "SLEEPY" && (
        <div className="dinky-zzz text-sm" aria-hidden="true">
          <span style={{ animationDelay: "1.2s" }}>z</span>
          <span style={{ animationDelay: "2.2s" }}>z</span>
          <span style={{ animationDelay: "3.2s" }}>Z</span>
        </div>
      )}
    </div>
  );
}
