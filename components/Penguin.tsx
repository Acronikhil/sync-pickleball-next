import type { ThemeSpec } from "@/lib/themes";

/**
 * Dinky, Sync's penguin: the mascot from the statue by the courts, drawn as SVG
 * and kitted out in a club headband with the logo's lime sparkle, or in a
 * festival outfit (see lib/themes.ts).
 *
 * Poses are CSS-driven (see `.penguin` in globals.css), so this stays a plain
 * server component and callers just flip `pose`:
 *   idle   blinks now and then
 *   wave   blinks and waves its right flipper
 *   cheer  both flippers up, hopping
 *
 * `rich` adds what the animated Dinky needs (see components/dinky): the Sync
 * paddle and a ball, eyebrows, eyelids, happy eyes, an open-beak smile like
 * the statue's, and a wrapper so he can look around. Off by default, so every
 * other Dinky on the site is drawn exactly as before.
 *
 * `waiter` dresses him for the café: a bow tie, an order pad and a pencil.
 */
export function Penguin({
  pose = "idle",
  outfit = "none",
  className = "",
  rich = false,
  waiter = false,
}: {
  pose?: "idle" | "wave" | "cheer";
  outfit?: ThemeSpec["outfit"];
  className?: string;
  rich?: boolean;
  waiter?: boolean;
}) {
  const hat = outfit === "santa" || outfit === "party";

  return (
    <svg
      viewBox="0 0 120 140"
      className={`penguin ${className}`}
      data-pose={pose}
      aria-hidden="true"
    >
      <g className="penguin-body">
        {/* feet */}
        <ellipse cx="44" cy="131" rx="14" ry="6.5" fill="#ff8a3d" />
        <ellipse cx="76" cy="131" rx="14" ry="6.5" fill="#ff8a3d" />

        {/* flippers (behind the body) */}
        <ellipse className="penguin-wing-l" cx="22" cy="88" rx="9" ry="25" fill="#3f3b4d" transform="rotate(18 22 88)" />
        {rich ? (
          // The right flipper holds the Sync paddle, so they move together.
          <g className="penguin-wing-r">
            <ellipse cx="98" cy="88" rx="9" ry="25" fill="#3f3b4d" transform="rotate(-18 98 88)" />
            <g className="dinky-paddle">
              <g transform="translate(103 108) rotate(24) scale(0.3) translate(-50 -140)">
                <rect x="40" y="96" width="20" height="70" rx="8" fill="#17102e" />
                <path d="M42 110h16M42 122h16M42 134h16M42 146h16" stroke="#3a2b66" strokeWidth="3" />
                <rect x="6" y="4" width="88" height="100" rx="40" fill="#6a4fc0" stroke="#d8f65a" strokeWidth="5" />
                <ellipse cx="38" cy="34" rx="22" ry="16" fill="#8f74e6" opacity="0.7" />
                <text x="50" y="62" textAnchor="middle" fontSize="24" fontWeight="800" fill="#f7f4ff" style={{ fontFamily: "var(--font-display)", letterSpacing: "-0.04em" }}>
                  sync
                </text>
              </g>
            </g>
          </g>
        ) : (
          <ellipse className="penguin-wing-r" cx="98" cy="88" rx="9" ry="25" fill="#3f3b4d" transform="rotate(-18 98 88)" />
        )}

        {/* body and belly */}
        <ellipse cx="60" cy="86" rx="40" ry="46" fill="#4a4659" />
        <ellipse cx="60" cy="94" rx="29" ry="35" fill="#fbf9ff" />

        {/* head */}
        <circle cx="60" cy="46" r="36" fill="#4a4659" />
        {/* face mask: two lobes round the eyes, joined over the beak */}
        <circle cx="47" cy="49" r="17" fill="#fbf9ff" />
        <circle cx="73" cy="49" r="17" fill="#fbf9ff" />
        <ellipse cx="60" cy="61" rx="22" ry="14" fill="#fbf9ff" />

        {outfit === "holi" && (
          // Streaks of gulal on the head, cheek and belly.
          <g opacity="0.85">
            <path d="M34 22 Q44 12 58 16 Q50 24 36 28Z" fill="#e2407a" />
            <path d="M74 14 Q88 16 92 28 Q82 26 74 20Z" fill="#39b37a" />
            <ellipse cx="82" cy="63" rx="7" ry="4" fill="#f2a52b" />
            <path d="M46 98 Q56 90 70 96 Q62 106 48 104Z" fill="#4a7be0" />
            <circle cx="70" cy="114" r="4" fill="#a35ce0" />
          </g>
        )}

        {/* club headband + sparkle (under any hat) */}
        {!hat && (
          <>
            <path d="M27 33 Q60 12 93 33" fill="none" stroke="#6a4fc0" strokeWidth="7" strokeLinecap="round" />
            <path d="M60 15c.6 4 2.6 6 6.6 6.6-4 .6-6 2.6-6.6 6.6-.6-4-2.6-6-6.6-6.6 4-.6 6-2.6 6.6-6.6z" fill="#d8f65a" />
          </>
        )}

        {/* eyes */}
        <g className="penguin-eyes">
          {/* Pupils move as one; PenguinGaze points them at the cursor. */}
          <g className={rich ? "dinky-look" : undefined}>
            <g className="penguin-pupils">
              <circle cx="48" cy="49" r="8.5" fill="#1b1530" />
              <circle cx="72" cy="49" r="8.5" fill="#1b1530" />
              <circle cx="51" cy="45.5" r="3" fill="#fff" />
              <circle cx="75" cy="45.5" r="3" fill="#fff" />
              {rich && (
                // Extra shine for big, watery sad eyes.
                <g className="dinky-shine">
                  <circle cx="45" cy="52.5" r="1.7" fill="#fff" />
                  <circle cx="69" cy="52.5" r="1.7" fill="#fff" />
                </g>
              )}
              {rich && (
                // Tears welling up along the bottom of each eye.
                <g className="dinky-well">
                  <path d="M40.6 52 Q48 60.5 55.4 52 Q48 55.8 40.6 52Z" fill="#8fd3ff" opacity="0.9" />
                  <path d="M64.6 52 Q72 60.5 79.4 52 Q72 55.8 64.6 52Z" fill="#8fd3ff" opacity="0.9" />
                </g>
              )}
            </g>
          </g>
        </g>

        {/* cheeks and beak */}
        <g className={rich ? "dinky-cheeks" : undefined}>
          <ellipse cx="38" cy="62" rx="5" ry="3" fill="#ff9fb5" opacity="0.75" />
          <ellipse cx="82" cy="62" rx="5" ry="3" fill="#ff9fb5" opacity="0.75" />
        </g>
        <path className={rich ? "dinky-beak" : undefined} d="M52 59 Q60 54 68 59 Q60 70 52 59Z" fill="#ff8a3d" />

        {rich && (
          <>
            {/* Eyelids: drawn in the face's white, with a lash line, closing from the top. */}
            <g className="dinky-lids">
              <g className="dinky-lid-l">
                <circle cx="48" cy="49" r="10.5" fill="#fbf9ff" />
                <path d="M37.5 49 A10.5 10.5 0 0 0 58.5 49" fill="none" stroke="#1b1530" strokeWidth="2" strokeLinecap="round" />
              </g>
              <g className="dinky-lid-r">
                <circle cx="72" cy="49" r="10.5" fill="#fbf9ff" />
                <path d="M61.5 49 A10.5 10.5 0 0 0 82.5 49" fill="none" stroke="#1b1530" strokeWidth="2" strokeLinecap="round" />
              </g>
            </g>
            {/* Happy eyes, ^ ^, for celebrating and saying hello. */}
            <g className="dinky-happy" fill="none" stroke="#1b1530" strokeWidth="3.4" strokeLinecap="round">
              <path d="M40.5 52 Q48 41 55.5 52" />
              <path d="M64.5 52 Q72 41 79.5 52" />
            </g>
            {/* Eyebrows: raised when excited, worried when sad. */}
            <path className="dinky-brow dinky-brow-l" d="M40 35.5 Q47 32 54.5 35" fill="none" stroke="#1b1530" strokeWidth="2.6" strokeLinecap="round" />
            <path className="dinky-brow dinky-brow-r" d="M65.5 35 Q73 32 80 35.5" fill="none" stroke="#1b1530" strokeWidth="2.6" strokeLinecap="round" />
            {/* Sad: brows that lift in the middle, and tears rolling down. */}
            <g className="dinky-sad">
              <path d="M40.5 38 Q47.5 36.5 54 31.5" fill="none" stroke="#1b1530" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M66 31.5 Q72.5 36.5 79.5 38" fill="none" stroke="#1b1530" strokeWidth="2.6" strokeLinecap="round" />
              <path className="dinky-tear dinky-tear-l" d="M41 57 C38.2 61 38.2 64 41 64 C43.8 64 43.8 61 41 57Z" fill="#8fd3ff" />
              <path className="dinky-tear dinky-tear-r" d="M79 57 C76.2 61 76.2 64 79 64 C81.8 64 81.8 61 79 57Z" fill="#8fd3ff" />
            </g>
            {/* The statue's open-beak smile. */}
            <g className="dinky-smile">
              <path d="M53 59.5 Q60 71.5 67 59.5 Q60 62 53 59.5Z" fill="#ff8a3d" />
              <path d="M55 60.3 Q60 68.5 65 60.3 Q60 62.4 55 60.3Z" fill="#b8342a" />
              <ellipse cx="60" cy="64.6" rx="3.2" ry="1.7" fill="#ff7f93" />
              <path d="M51 58.5 Q60 52.5 69 58.5 Q60 61.5 51 58.5Z" fill="#ff8a3d" />
            </g>
          </>
        )}

        {outfit === "santa" && (
          <g>
            <path d="M30 24 C34 -6 74 -14 100 4 C92 8 88 14 90 24 Z" fill="#d62d3c" />
            <rect x="24" y="19" width="72" height="12" rx="6" fill="#fbf9ff" />
            <circle cx="101" cy="5" r="7" fill="#fbf9ff" />
          </g>
        )}

        {outfit === "party" && (
          <g>
            <path d="M42 22 L60 -20 L78 22 Z" fill="#8a5cff" />
            <path d="M47.5 9 L72.5 9 L70 3 L50 3 Z M53 -4 L67 -4 L65 -9 L55 -9 Z" fill="#d8f65a" />
            <circle cx="60" cy="-21" r="5" fill="#ff8a65" />
            <ellipse cx="60" cy="22" rx="19" ry="3" fill="#6a4fc0" />
          </g>
        )}

        {outfit === "garland" && (
          // A marigold garland round the neck.
          <g>
            {Array.from({ length: 13 }, (_, i) => {
              const a = Math.PI * (0.08 + (i / 12) * 0.84);
              return (
                <circle
                  key={i}
                  cx={60 - Math.cos(a) * 34}
                  cy={74 + Math.sin(a) * 16}
                  r="4.6"
                  fill={i % 2 ? "#ffb703" : "#fb8500"}
                />
              );
            })}
          </g>
        )}

        {waiter && (
          <>
            {/* Bow tie */}
            <g>
              <path d="M60 82 L49 76.5 L49 87.5 Z M60 82 L71 76.5 L71 87.5 Z" fill="#6a4fc0" strokeLinejoin="round" stroke="#6a4fc0" strokeWidth="1.5" />
              <circle cx="60" cy="82" r="3" fill="#d8f65a" />
            </g>
            {/* Order pad, held in front */}
            <g className="dinky-pad" transform="rotate(-8 64 102)">
              <rect x="52" y="90" width="24" height="26" rx="2.5" fill="#fffbea" stroke="#1b1530" strokeWidth="1.2" />
              <rect x="52" y="90" width="24" height="5" rx="2" fill="#d8f65a" stroke="#1b1530" strokeWidth="1.2" />
              <path className="dinky-pad-lines" d="M56 100h16M56 105h13M56 110h15" stroke="#9085e9" strokeWidth="1.6" strokeLinecap="round" />
            </g>
            {/* Pencil, in the right flipper */}
            <g className="dinky-pencil">
              <g transform="rotate(40 84 96)">
                <rect x="79.5" y="84" width="5" height="18" rx="1" fill="#ffc83d" stroke="#1b1530" strokeWidth="1" />
                <rect x="79.5" y="82" width="5" height="3.5" rx="1" fill="#ff9fb5" stroke="#1b1530" strokeWidth="1" />
                <path d="M79.5 102 L82 107 L84.5 102 Z" fill="#f3d9b1" stroke="#1b1530" strokeWidth="1" strokeLinejoin="round" />
              </g>
            </g>
          </>
        )}
      </g>

      {rich && (
        // The ball he bounces on his paddle. Outside the body group, so it can fly free.
        <g className="dinky-ball">
          <circle cx="118" cy="63" r="5.2" fill="#d8f65a" />
          <circle cx="116.2" cy="61.4" r="1.1" fill="#9fbf1e" />
          <circle cx="120" cy="62" r="1.1" fill="#9fbf1e" />
          <circle cx="117.6" cy="65.4" r="1.1" fill="#9fbf1e" />
          <circle cx="116.4" cy="61" r="2" fill="#f1ffb0" opacity="0.6" />
        </g>
      )}
    </svg>
  );
}
