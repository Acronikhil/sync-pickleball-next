"use client";

import { useEffect, useState } from "react";
import type { PartyContent } from "@/lib/content";
import { useEventStage } from "./useEventStage";

const HIDDEN_KEY = "sync-party-nudge-hidden";

/**
 * A small card on the home page pointing at the party page. It waits until
 * the header is scrolled past, so it never covers the hero's buttons, and
 * closes for the visit.
 */
export function PartyNudge({ party }: { party: PartyContent }) {
  const stage = useEventStage(party);
  const [shown, setShown] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    setShown(sessionStorage.getItem(HIDDEN_KEY) !== "1");
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  if (!shown || !scrolled || stage === "over") return null;

  return (
    <div className="party-nudge fixed bottom-5 left-1/2 z-50 flex w-max max-w-[calc(100vw-7rem)] -translate-x-1/2 items-center gap-1 rounded-full border border-lime/30 bg-night/85 py-1.5 pl-4 pr-1.5 font-sans text-sm shadow-[0_10px_40px_-10px_rgb(216_246_90/0.5)] backdrop-blur-md">
      <a href="/christmas/" className="font-semibold text-cream no-underline hover:text-lime">
        🎄 {party.nudgeText}
      </a>
      <button
        type="button"
        aria-label="Close"
        onClick={() => {
          sessionStorage.setItem(HIDDEN_KEY, "1");
          setShown(false);
        }}
        className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-lg text-mist/60 hover:bg-white/10 hover:text-cream"
      >
        ×
      </button>
    </div>
  );
}
