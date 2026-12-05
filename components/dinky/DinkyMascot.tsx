"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dinky, type DinkyState } from "@/lib/dinky/controller";
import { festivalPose, type Pose } from "@/lib/dinky/poses";
import { DinkyFigure } from "./DinkyFigure";
import type { ThemeSpec } from "@/lib/themes";

const CONFETTI = ["#d8f65a", "#b7a2f2", "#ff8a65", "#9085e9", "#f7f4ff"];
/** Coins he tosses for GIFT, in three handfuls: [sideways, how high (in coin widths), delay]. */
const COINS: [number, number, number][] = [
  [1.6, 3.2, 0.15], [2.8, 2.4, 0.22], [0.6, 3.8, 0.3],
  [2.2, 3.6, 0.95], [3.4, 2.2, 1.02], [1.0, 3.0, 1.1],
  [2.6, 3.9, 1.75], [1.4, 2.6, 1.82], [3.6, 3.0, 1.9],
];

/** Which pose each state puts him in. IDLE is his everyday look (see below). */
const STATE_POSE: Partial<Record<DinkyState, Pose>> = {
  EXCITED: "excited",
  SAD: "sad",
  CELEBRATE: "party",
  GIFT: "excited",
  HOVER: "amazed",
  SLEEPY: "sleepy",
  WELCOME_BACK: "wave",
};

/** The controller's state, for React. Server render is always idle. */
export function useDinky() {
  return useSyncExternalStore(dinky.subscribe, dinky.get, dinky.get);
}

/**
 * Dinky, animated: one drawing whose parts move into each mood (DinkyFigure),
 * and whole-body motion in CSS (hops, a droop, a doze) under "Dinky, animated"
 * in globals.css. When he's idle he does paddle tricks with a ball, unless the
 * site is dressed for a festival, when he shows off his outfit instead.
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
  /** CafÃ© waiter: dressed for it, and what he's doing with the order pad. */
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
    return () => {
      unregister();
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return (
    <div
      ref={ref}
      className={`dinky relative ${className}`}
      data-dinky={state.toLowerCase()}
      data-pose={pose}
      data-waking={waking ? "true" : undefined}
      data-paused={paused ? "true" : undefined}
      data-waiter={waiter}
      style={{ "--dinky-lean": `${(look.x * 1.6).toFixed(2)}deg` } as React.CSSProperties}
    >
      <div className="dinky-rig">
        <div className="dinky-body">
          <DinkyFigure pose={pose} outfit={outfit} look={state === "HOVER" ? look : undefined} className="dinky-pic" />
        </div>
        {pose === "paddle" && (
          <span className="dinky-ball-wrap dinky-ball-fade-in" aria-hidden="true">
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
