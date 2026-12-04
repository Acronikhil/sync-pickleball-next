import type { ThemeSpec } from "@/lib/themes";
import { festivalPose, poseSrc, type Pose } from "@/lib/dinky/poses";

/**
 * Dinky, Sync's penguin, as a still picture (artwork in public/dinky). In a
 * festival outfit when the site theme has one (see lib/themes.ts).
 *
 *   idle   standing, smiling
 *   wave   waving hello
 *   cheer  both flippers up
 *
 * The animated Dinky that reacts to bookings is components/dinky/DinkyMascot.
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
  const picture: Pose = festivalPose(outfit) ?? (pose === "cheer" ? "excited" : pose);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={poseSrc(picture)}
      alt=""
      aria-hidden="true"
      width={401}
      height={420}
      draggable={false}
      className={`penguin select-none ${className}`}
      data-pose={pose}
    />
  );
}
