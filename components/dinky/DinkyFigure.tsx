"use client";

import { useEffect, useId, useRef } from "react";
import type { ThemeSpec } from "@/lib/themes";
import type { Pose } from "@/lib/dinky/poses";
import { createRig, type Rig } from "@/lib/dinky/rig";

type Outfit = ThemeSpec["outfit"];

/** Festival poses are his everyday stance; the outfit is drawn on top. */
const FESTIVAL_POSES: Pose[] = ["christmas", "newyear", "diwali", "holi", "anniversary", "birthday"];

const INK = "#34323f";
const FACE = "#fbfbff";

/**
 * Dinky, drawn once with moving parts (see lib/dinky/rig.ts). Give him a pose
 * and he moves into it: no pictures swap, so changing mood is always smooth.
 * The festival outfit is part of the drawing, so he keeps it on whatever he's
 * doing. Fills its box at the usual 401 x 420 frame, feet at the bottom.
 */
export function DinkyFigure({
  pose,
  outfit = "none",
  look,
  className = "",
}: {
  pose: Pose;
  outfit?: Outfit;
  look?: { x: number; y: number };
  className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const rig = useRef<Rig | null>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (name: string) => `${name}-${uid}`;
  const url = (name: string) => `url(#${id(name)})`;
  const shown: Pose = FESTIVAL_POSES.includes(pose) ? "idle" : pose;

  // Bring him to life, and only animate while he's on screen and the tab is open.
  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const r = createRig(svg, shown, still);
    rig.current = r;
    let onScreen = false;
    const update = () => r.setRunning(onScreen && !document.hidden);
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      update();
    });
    io.observe(svg);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
      r.destroy();
      rig.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => rig.current?.setPose(shown), [shown]);
  useEffect(() => rig.current?.setLook(look ?? { x: 0, y: 0 }), [look?.x, look?.y]); // eslint-disable-line react-hooks/exhaustive-deps

  const eye = (clip: string, x: number) => (
    <g data-part="eye" transform={`translate(${x} 180) scale(0.86 1.02)`}>
      <g data-part="eye-open" clipPath={url(clip)}>
        {/* white of the eye, a blue iris (dark at the top, light at the bottom), a big pupil */}
        <circle r="23" fill="#fdfdff" />
        <g data-part="pupil">
          <circle cx="1" cy="0" r="20" fill={url("iris")} />
          <circle cx="1" cy="-1" r="10.5" fill="#101626" />
          <circle cx="-6" cy="-8" r="6" fill="#fff" />
          <circle cx="8" cy="7" r="2.4" fill="#fff" fillOpacity="0.8" />
        </g>
        <rect data-part="lid" x="-26" y="-26" width="52" height="0" fill={FACE} />
        <line data-part="lid-line" x1="-24" x2="24" y1="-26" y2="-26" stroke="#1d2433" strokeWidth="4" strokeLinecap="round" opacity="0" />
      </g>
      <circle data-part="eye-open" r="23" fill="none" stroke="#1d2433" strokeWidth="3" />
      <path data-part="eye-happy" d="M-18 6 Q0 -16 18 6" fill="none" stroke="#1d2433" strokeWidth="6" strokeLinecap="round" opacity="0" />
      <path data-part="eye-shut" d="M-19 0 Q0 14 19 0 M-19 0 l-6 -3 M19 0 l6 -3" fill="none" stroke="#1d2433" strokeWidth="5" strokeLinecap="round" opacity="0" />
    </g>
  );

  return (
    <svg
      ref={ref}
      viewBox="0 0 400 420"
      className={`dinky-figure ${className}`}
      overflow="visible"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={id("iris")} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#1c3354" />
          <stop offset="0.5" stopColor="#2f6b9e" />
          <stop offset="1" stopColor="#62b8de" />
        </linearGradient>
        <radialGradient id={id("bellyEdge")} cx="50%" cy="42%" r="62%">
          <stop offset="0.6" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dcdcf0" />
        </radialGradient>
        <linearGradient id={id("fur")} x1="0" x2="1">
          <stop offset="0" stopColor="#5a5a68" />
          <stop offset="0.3" stopColor="#3a3a46" />
          <stop offset="1" stopColor="#2c2c36" />
        </linearGradient>
        <linearGradient id={id("belly")} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.75" stopColor="#f4f4fb" />
          <stop offset="1" stopColor="#dfe1ee" />
        </linearGradient>
        <linearGradient id={id("smoothie")} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#ff9fb8" />
          <stop offset="0.5" stopColor="#c9a2f2" />
          <stop offset="1" stopColor="#d8f65a" />
        </linearGradient>
        <filter id={id("soft")} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="0.9" />
        </filter>
        <filter id={id("blush")} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <clipPath id={id("eyeL")}><circle r="23" /></clipPath>
        <clipPath id={id("eyeR")}><circle r="23" /></clipPath>
      </defs>

      <g data-part="root" filter={url("soft")}>
        {/* feet stay planted; when he sits they poke forward */}
        <g data-part="feet" stroke="#a8622a" strokeWidth="3" fill="#f6a94e">
          <path d="M128 404 q8 -22 36 -20 q26 2 30 20 q-4 8 -14 6 q-6 6 -14 2 q-8 6 -16 0 q-14 4 -22 -8z" />
          <path d="M272 404 q-8 -22 -36 -20 q-26 2 -30 20 q4 8 14 6 q6 6 14 2 q8 6 16 0 q14 4 22 -8z" />
          <path d="M150 400 q2 6 0 10 M166 401 q2 6 0 10 M250 400 q-2 6 0 10 M234 401 q-2 6 0 10" fill="none" strokeWidth="2" strokeLinecap="round" />
        </g>

        <g data-part="body">
          <path d="M200 200 C258 200 288 262 290 326 C292 386 254 408 200 408 C146 408 108 386 110 326 C112 262 142 200 200 200 Z" fill={url("fur")} stroke={INK} strokeWidth="3.5" />
          <path d="M200 236 C240 236 264 288 264 334 C264 380 236 399 200 399 C164 399 136 380 136 334 C136 288 160 236 200 236 Z" fill={url("bellyEdge")} />

          {outfit === "holi" && (
            <g opacity="0.85">
              <Splash x={170} y={318} size={1.15} color="#ff5fa2" turn={0} />
              <Splash x={230} y={352} size={1} color="#3fc47a" turn={70} />
              <Splash x={218} y={292} size={0.75} color="#ffc928" turn={160} />
              <Splash x={166} y={370} size={0.65} color="#5a9bff" turn={230} />
            </g>
          )}
          {outfit === "garland" && (
            <g>
              {Array.from({ length: 9 }, (_, i) => {
                const a = Math.PI * (0.1 + (i / 8) * 0.8);
                return <Marigold key={i} x={200 - Math.cos(a) * 64} y={240 + Math.sin(a) * 50} r={12} yellow={i % 2 === 1} />;
              })}
            </g>
          )}

          {/* things he holds: drawn before the flippers so the flippers grip them */}
          <g data-part="paddle" opacity="0">
            <path d="M72 292 L60 246" stroke="#2a2235" strokeWidth="11" strokeLinecap="round" />
            <path d="M72 292 L64 262" stroke="#4a3d78" strokeWidth="7" strokeLinecap="round" />
            <ellipse cx="51" cy="212" rx="31" ry="38" transform="rotate(-14 51 212)" fill="#8a7ee0" stroke="#3b3270" strokeWidth="4" />
            <ellipse cx="45" cy="200" rx="12" ry="16" transform="rotate(-14 45 200)" fill="#fff" fillOpacity="0.18" />
          </g>
          <g data-part="cup" opacity="0">
            <path d="M206 266 L203 214" stroke="#ff6fa0" strokeWidth="6" strokeLinecap="round" />
            <path d="M174 270 L226 270 L218 344 Q200 350 182 344 Z" fill={url("smoothie")} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <path d="M170 270 Q200 252 230 270 Z" fill="#fff" fillOpacity="0.85" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <path d="M184 282 L188 336" stroke="#fff" strokeOpacity="0.55" strokeWidth="4" strokeLinecap="round" />
          </g>
          <g data-part="pad" opacity="0">
            <path d="M188 262 l-16 -9 v18 z M212 262 l16 -9 v18 z" fill="#2a2235" stroke="#2a2235" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="200" cy="262" r="6" fill="#8a7ee0" stroke="#2a2235" strokeWidth="2" />
            <rect x="214" y="296" width="50" height="62" rx="6" transform="rotate(8 239 327)" fill="#fff8e6" stroke={INK} strokeWidth="3" />
            <path d="M224 314 h30 M223 326 h30 M222 338 h22" transform="rotate(8 239 327)" stroke="#b7a2f2" strokeWidth="3" strokeLinecap="round" />
            <path d="M150 318 l26 -30" stroke="#f5c23a" strokeWidth="7" strokeLinecap="round" />
            <path d="M176 288 l4 -5" stroke="#2a2235" strokeWidth="4" strokeLinecap="round" />
          </g>

          <g data-part="flip-l">
            <path d="M4 -4 C-20 4 -44 40 -54 78 C-58 94 -48 100 -38 92 C-18 76 0 48 12 16 Z" fill="#363642" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M-6 6 C-24 22 -40 50 -48 80" fill="none" stroke="#6a6a7a" strokeWidth="3" strokeLinecap="round" />
          </g>
          <g data-part="flip-r">
            <path d="M-4 -4 C20 4 44 40 54 78 C58 94 48 100 38 92 C18 76 0 48 -12 16 Z" fill="#363642" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M6 6 C24 22 40 50 48 80" fill="none" stroke="#6a6a7a" strokeWidth="3" strokeLinecap="round" />
          </g>

          {outfit === "santa" && (
            <g strokeLinejoin="round">
              <path d="M128 250 Q200 278 272 250 L276 270 Q200 300 124 270 Z" fill="#d23a3a" stroke="#8a1f24" strokeWidth="3" />
              <path d="M150 262 v18 M178 268 v20 M222 268 v20 M250 262 v18" stroke="#3f9b5a" strokeWidth="7" />
              <path d="M246 276 L262 336 L240 338 L232 282 Z" fill="#d23a3a" stroke="#8a1f24" strokeWidth="3" />
              <path d="M240 300 l12 -2 M244 318 l13 -2" stroke="#3f9b5a" strokeWidth="6" />
            </g>
          )}

          {/* the head turns and tilts from the neck */}
          <g data-part="head">
            <ellipse cx="200" cy="166" rx="96" ry="90" fill={url("fur")} stroke={INK} strokeWidth="3.5" />
            <path d="M200 198 C195 160 186 126 158 122 C126 118 110 150 112 190 C114 228 150 254 200 256 C250 254 286 228 288 190 C290 150 274 118 242 122 C214 126 205 160 200 198 Z" fill={FACE} />
            <path d="M118 222 C140 248 170 256 200 256 C230 256 260 248 282 222" fill="none" stroke="#dcdcf0" strokeWidth="7" strokeLinecap="round" />
            {outfit === "holi" && (
              <g opacity="0.8">
                <Splash x={256} y={130} size={0.7} color="#b45cff" turn={40} />
                <Splash x={130} y={150} size={0.45} color="#3fc47a" turn={200} />
              </g>
            )}
            <g data-part="cheeks" fill="#f4a0b0" filter={url("blush")}>
              <ellipse cx="138" cy="214" rx="17" ry="10" />
              <ellipse cx="262" cy="214" rx="17" ry="10" />
            </g>
            <g data-part="brows" stroke="#2b2b36" strokeWidth="3.5" strokeLinecap="round" fill="none">
              <path data-part="brow-l" d="M148 150 Q160 143 172 148" />
              <path data-part="brow-r" d="M228 148 Q240 143 252 150" />
            </g>
            {eye("eyeL", 160)}
            {eye("eyeR", 240)}
            <g data-part="tears" fill="#8fd3ff" stroke="#3b86d1" strokeWidth="2" opacity="0">
              <path data-part="tear" d="M150 206 q-7 12 0 16 q7 -4 0 -16z" />
              <path data-part="tear" d="M250 206 q-7 12 0 16 q7 -4 0 -16z" />
            </g>
            {/* beak: an open mouth behind the top beak */}
            <g transform="translate(200 214)">
              <ellipse data-part="mouth" rx="14" ry="0" cy="8" fill="#b5475a" stroke="#8a3a2a" strokeWidth="2" />
            </g>
            <path d="M174 205 Q200 190 226 205 Q222 222 200 225 Q178 222 174 205 Z" fill="#f6a94e" stroke="#a8622a" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M179 208 Q200 218 221 208" stroke="#b8692c" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            <path d="M186 202 Q198 197 210 199" stroke="#ffd08a" strokeWidth="3" strokeLinecap="round" fill="none" />

            <Headwear outfit={outfit} />
          </g>
        </g>
      </g>
    </svg>
  );
}

/** Hats and crowns sit on his head and move with it. */
function Headwear({ outfit }: { outfit: Outfit }) {
  if (outfit === "santa") {
    return (
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M104 128 C110 60 190 40 250 58 C292 70 318 100 318 140 C306 120 290 104 272 98 C250 96 200 98 104 128 Z" fill="#d23a3a" stroke="#8a1f24" strokeWidth="3" />
        <path d="M150 78 C190 60 240 62 262 78" stroke="#fff" strokeOpacity="0.25" strokeWidth="8" fill="none" />
        <path d="M96 134 C150 100 240 92 300 120 C306 124 304 140 296 140 C240 116 160 120 104 150 C94 154 88 140 96 134 Z" fill="#fdfbf6" stroke="#c9c4d6" strokeWidth="2.5" />
        <circle cx="318" cy="146" r="17" fill="#fdfbf6" stroke="#c9c4d6" strokeWidth="2.5" />
      </g>
    );
  }
  if (outfit === "newyear" || outfit === "party") {
    return (
      <g transform="translate(222 92) rotate(14)" strokeLinejoin="round" strokeLinecap="round">
        <path d="M-38 0 L0 -112 L38 0 A38 9 0 0 1 -38 0 Z" fill="#f6c945" />
        <path d="M-30 -24 L28 -44 L22 -28 L-34 -8 Z M-16 -64 L14 -74 L9 -58 L-21 -48 Z M-36 4 L36 -20 L38 -2 Q0 12 -38 2 Z" fill="#8250c4" />
        <path d="M-27 -8 L-6 -80" stroke="#fff" strokeOpacity="0.5" strokeWidth="3.5" fill="none" />
        <path d="M-38 0 L0 -112 L38 0 A38 9 0 0 1 -38 0 Z" fill="none" stroke={INK} strokeWidth="3.5" />
        <path d="M-12 -24 l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 Z M10 -66 l1.6 -4 l1.6 4 l4 1.6 l-4 1.6 l-1.6 4 l-1.6 -4 l-4 -1.6 Z" fill="#fff6c8" />
        <g transform="translate(0 -114)" fill="#f6c945" stroke={INK} strokeWidth="3">
          <circle cx="0" cy="-8" r="6" />
          <circle cx="8" cy="-3" r="6" />
          <circle cx="6" cy="6" r="6" />
          <circle cx="-4" cy="7" r="6" />
          <circle cx="-8" cy="-2" r="6" />
          <circle r="8" stroke="none" />
        </g>
      </g>
    );
  }
  if (outfit === "anniversary") {
    return (
      <g transform="translate(200 84) rotate(-6)" strokeLinejoin="round">
        <path d="M-48 10 L-54 -38 L-26 -12 L0 -50 L26 -12 L54 -38 L48 10 Q0 22 -48 10 Z" fill="#f6c945" stroke="#a87b12" strokeWidth="3.5" />
        <path d="M-46 0 Q0 12 46 0" stroke="#e0a92a" strokeWidth="5" fill="none" />
        <circle cx="0" cy="-2" r="7" fill="#8250c4" stroke="#4a2d7a" strokeWidth="2" />
        <circle cx="-28" cy="2" r="5" fill="#d8f65a" stroke="#7f9a12" strokeWidth="2" />
        <circle cx="28" cy="2" r="5" fill="#d8f65a" stroke="#7f9a12" strokeWidth="2" />
        <circle cx="0" cy="-54" r="8" fill="#d8f65a" stroke="#7f9a12" strokeWidth="2" />
        <circle cx="-54" cy="-42" r="5" fill="#f6c945" stroke="#a87b12" strokeWidth="2" />
        <circle cx="54" cy="-42" r="5" fill="#f6c945" stroke="#a87b12" strokeWidth="2" />
      </g>
    );
  }
  if (outfit === "holi") {
    return (
      <g strokeLinejoin="round">
        <path d="M104 150 C130 96 270 96 296 150 L290 162 C262 112 138 112 110 162 Z" fill="#ff5fa2" stroke="#b0306a" strokeWidth="3" />
        <path d="M150 116 q8 4 16 -2 M214 108 q8 6 16 0 M256 124 q6 6 14 2" stroke="#ffd23f" strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M282 140 l26 -18 l2 30 z M282 140 l30 12 l-20 20 z" fill="#5fd38a" stroke="#2e8a52" strokeWidth="3" />
        <circle cx="284" cy="142" r="7" fill="#ffd23f" stroke="#b08a12" strokeWidth="2" />
      </g>
    );
  }
  if (outfit === "garland") {
    return (
      <g>
        {Array.from({ length: 7 }, (_, i) => {
          const a = Math.PI * (1.18 + (i / 6) * 0.64);
          return <Marigold key={i} x={200 + Math.cos(a) * 90} y={156 + Math.sin(a) * 70} r={i === 3 ? 14 : 11} yellow={i % 2 === 1} />;
        })}
        <path d="M188 70 q12 -10 24 0" fill="none" stroke="#4f9a4a" strokeWidth="5" strokeLinecap="round" />
      </g>
    );
  }
  return null;
}

/** A marigold: a ring of round petals around a deeper centre. */
function Marigold({ x, y, r, yellow }: { x: number; y: number; r: number; yellow: boolean }) {
  const petal = yellow ? "#ffc53d" : "#ff8a1f";
  const deep = yellow ? "#f29a12" : "#d9600b";
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return <circle key={i} cx={Math.cos(a) * r * 0.55} cy={Math.sin(a) * r * 0.55} r={r * 0.5} fill={petal} stroke={deep} strokeWidth="1.5" />;
      })}
      <circle r={r * 0.45} fill={petal} />
      <circle r={r * 0.28} fill={deep} />
    </g>
  );
}

/** A splash of Holi colour: an uneven blob with a couple of drops flicked off it. */
function Splash({ x, y, size, color, turn }: { x: number; y: number; size: number; color: string; turn: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`} fill={color}>
      <path d="M0 -17 C9 -20 14 -10 19 -8 C27 -5 24 6 17 9 C14 16 6 21 -2 17 C-10 22 -20 15 -17 6 C-25 0 -19 -10 -11 -11 C-8 -17 -4 -17 0 -17 Z" />
      <circle cx="25" cy="-14" r="3.5" />
      <circle cx="-22" cy="17" r="2.6" />
      <circle cx="10" cy="26" r="2" />
    </g>
  );
}