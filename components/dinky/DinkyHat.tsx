import { useRef } from "react";
import type { Hat, HatPlace } from "@/lib/dinky/hats";
import type { Pose } from "@/lib/dinky/poses";

/**
 * The festival hat on Dinky's head. It glides to the new spot when his pose
 * changes (in step with the picture blend), and fades out for pictures that
 * already have the outfit drawn in. Sits inside the element that breathes
 * and hops, so it moves with him.
 */
export function DinkyHat({ hat, pose }: { hat: Hat | null; pose: Pose }) {
  const last = useRef<HatPlace | null>(null);
  if (!hat) return null;
  const place = hat.on[pose];
  if (place) last.current = place;
  const at = place ?? last.current;
  if (!at) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={hat.src}
      alt=""
      aria-hidden="true"
      draggable={false}
      className="dinky-hat"
      style={{
        left: `${at.x}%`,
        top: `${at.y}%`,
        width: `${at.w}%`,
        transform: at.r ? `rotate(${at.r}deg)` : undefined,
        transformOrigin: hat.origin,
        opacity: place ? 1 : 0,
      }}
    />
  );
}
