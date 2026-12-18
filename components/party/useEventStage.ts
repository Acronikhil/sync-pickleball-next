"use client";

import { useEffect, useState } from "react";
import { eventStage, type EventStage, type PartyContent } from "@/lib/content";

/** Starts as "upcoming" so the static HTML matches, then follows the clock. */
export function useEventStage(party: PartyContent): EventStage {
  const [stage, setStage] = useState<EventStage>("upcoming");
  useEffect(() => {
    const update = () => setStage(eventStage(party, Date.now()));
    update();
    const t = setInterval(update, 30_000);
    return () => clearInterval(t);
  }, [party]);
  return stage;
}

export const stageLabel = (stage: EventStage) => (stage === "live" ? "Live now" : "Upcoming event");
