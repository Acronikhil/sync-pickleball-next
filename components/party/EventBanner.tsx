"use client";

import type { PartyContent } from "@/lib/content";
import { Icon } from "@/components/Icon";
import { stageLabel, useEventStage } from "./useEventStage";

export function EventBanner({ party }: { party: PartyContent }) {
  const stage = useEventStage(party);
  if (stage === "over") return null;
  const live = stage === "live";

  return (
    <a
      href="/christmas/"
      className="relative z-55 flex min-h-10 items-center justify-center gap-2 bg-gradient-to-r from-[#7a1f2b] via-[#a3263a] to-[#1f5a3a] px-4 py-1 text-center font-sans text-xs font-medium leading-snug text-white no-underline sm:text-sm"
    >
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider sm:text-xs">
        <span className={`size-1.5 rounded-full ${live ? "animate-pulse bg-[#ff5a5f]" : "bg-lime"}`} aria-hidden />
        {stageLabel(stage)}
      </span>
      <span className="truncate">{party.bannerText}</span>
      <Icon name="arrow-right" className="size-3.5 shrink-0" />
    </a>
  );
}
