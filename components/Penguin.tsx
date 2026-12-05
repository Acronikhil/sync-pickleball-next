import type { ThemeSpec } from "@/lib/themes";
import { DinkyFigure } from "./dinky/DinkyFigure";

/**
 * Dinky, Sync's penguin, in one pose. In a festival outfit when the site
 * theme has one (see lib/themes.ts).
 *
 *   idle   standing, smiling
 *   wave   waving hello
 *   cheer  both flippers up
 *
 * The Dinky that reacts to bookings is components/dinky/DinkyMascot.
 */
export function Penguin({
  pose = "idle",
  outfit = "none",
  className = "",
}: {
  pose?: "idle" | "wave" | "cheer";
  outfit?: ThemeSpec["outfit"];
  className?: string;
}) {
  return <DinkyFigure pose={pose === "cheer" ? "excited" : pose} outfit={outfit} className={`penguin select-none ${className}`} />;
}
