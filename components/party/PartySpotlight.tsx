"use client";

import type { PartyContent } from "@/lib/content";
import { india, priceOf, rupees, when } from "@/lib/party";
import { DinkyMascot } from "@/components/dinky/DinkyMascot";
import { Icon } from "@/components/Icon";
import { stageLabel, useEventStage } from "./useEventStage";

const LIGHTS = ["#ff5a5f", "#d8f65a", "#ffd166", "#b7a2f2", "#5ad1ff"];

/** The party card on the home page, in the page flow so it never covers anything. */
export function PartySpotlight({ party }: { party: PartyContent }) {
  const stage = useEventStage(party);
  if (stage === "over") return null;
  const live = stage === "live";
  const date = when(india(party.startsAt), india(party.endsAt)) || party.dateText;
  const price = priceOf(party);

  return (
    <section aria-label={stageLabel(stage)} className="px-4 py-10 sm:px-6 sm:py-14">
      <a
        href="/christmas/"
        className="xmas-hero group relative mx-auto grid max-w-5xl items-center gap-4 overflow-hidden rounded-4xl border border-white/10 px-6 pb-8 pt-12 text-cream no-underline sm:grid-cols-[1fr_auto] sm:gap-8 sm:px-10 sm:pb-10 sm:pt-14"
      >
        <div className="pointer-events-none absolute inset-x-6 top-3 flex justify-between" aria-hidden>
          {Array.from({ length: 14 }, (_, i) => (
            <span
              key={i}
              className="xmas-bulb"
              style={{ "--bulb": LIGHTS[i % LIGHTS.length], animationDelay: `${(i % 5) * 0.3}s` } as React.CSSProperties}
            />
          ))}
        </div>

        <div className="relative text-center sm:text-left">
          <span className="inline-flex items-center gap-2 rounded-full border border-lime/40 bg-lime/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-lime">
            <span className={`size-2 rounded-full ${live ? "animate-pulse bg-[#ff5a5f]" : "bg-lime"}`} aria-hidden />
            {stageLabel(stage)}
          </span>
          <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            {party.title} <span className="xmas-shimmer">{party.titleAccent}</span>{" "}
            <span className="font-serif font-normal italic text-lilac">{party.titleScript}</span>
          </h2>
          {party.nudgeText && <p className="mt-3 text-mist/80">{party.nudgeText}</p>}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm sm:justify-start">
            {date && <span className="rounded-full bg-white/10 px-3 py-1.5 font-semibold">📅 {date}</span>}
            {price > 0 && <span className="rounded-full bg-white/10 px-3 py-1.5 font-semibold">🎟️ {rupees(price)} per person</span>}
          </div>
          <span className="xmas-cta mt-6 inline-flex items-center gap-2 rounded-full bg-lime px-7 py-3.5 font-display text-base font-bold text-night">
            {live ? "Join the party" : party.buttonLabel} 🎄
            <Icon name="arrow-right" className="size-4 transition-transform group-hover:translate-x-1" />
          </span>
        </div>

        <div className="relative order-first mx-auto w-24 sm:order-none sm:w-44" aria-hidden>
          <div className="xmas-glow absolute inset-x-0 bottom-0 h-16 rounded-full" />
          <DinkyMascot outfit="santa" className="relative w-full" />
        </div>
      </a>
    </section>
  );
}
