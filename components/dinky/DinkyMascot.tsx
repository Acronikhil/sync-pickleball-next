"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Penguin } from "@/components/Penguin";
import { dinky } from "@/lib/dinky/controller";
import type { ThemeSpec } from "@/lib/themes";

const CONFETTI = ["#d8f65a", "#b7a2f2", "#ff8a65", "#9085e9", "#f7f4ff"];

/** The controller's state, for React. Server render is always idle. */
export function useDinky() {
  return useSyncExternalStore(dinky.subscribe, dinky.get, dinky.get);
}

/**
 * Dinky, animated: the same penguin as everywhere else on the site (it draws
 * <Penguin rich />), showing whatever state the controller says. The motion
 * itself lives in globals.css under "Dinky, animated".
 *
 * Purely visual: what makes Dinky react (bookings, hovering Book Now,
 * inactivity, coming back) is in DinkyDirector and lib/dinky.
 */
export function DinkyMascot({
  outfit = "none",
  className = "",
}: {
  outfit?: ThemeSpec["outfit"];
  className?: string;
}) {
  const { state, seq, waking, look } = useDinky();
  const ref = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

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
      data-waking={waking ? "true" : undefined}
      data-paused={paused ? "true" : undefined}
      style={{ "--dinky-look-x": `${look.x}px`, "--dinky-look-y": `${look.y}px` } as React.CSSProperties}
    >
      <Penguin rich outfit={outfit} className="w-full" />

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

      {state === "SLEEPY" && (
        <div className="dinky-zzz text-sm" aria-hidden="true">
          <span style={{ animationDelay: "3s" }}>z</span>
          <span style={{ animationDelay: "4s" }}>z</span>
          <span style={{ animationDelay: "5s" }}>Z</span>
        </div>
      )}
    </div>
  );
}
