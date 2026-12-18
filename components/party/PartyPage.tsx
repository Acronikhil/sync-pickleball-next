"use client";

import { useEffect, useRef, useState } from "react";
import type { PartyContent } from "@/lib/content";
import { ClubError, club, payWithRazorpay, send, type Party, type Signup } from "@/lib/party";
import { DinkyMascot } from "@/components/dinky/DinkyMascot";
import { dinky } from "@/lib/dinky/controller";

const ZONE = "Asia/Kolkata";
const BULBS = ["#ff5a5f", "#d8f65a", "#ffd166", "#b7a2f2", "#5ad1ff"];
const BAUBLES = [
  { x: 52, color: "#ff5a5f", line: 40 },
  { x: 63, color: "#ffd166", line: 80 },
  { x: 89, color: "#b7a2f2", line: 54 },
  { x: 95, color: "#d8f65a", line: 100 },
];
const SNOW = Array.from({ length: 46 }, (_, i) => ({
  left: (i * 37) % 100,
  size: 3 + ((i * 7) % 6),
  duration: 7 + ((i * 13) % 9),
  delay: -((i * 11) % 14),
  drift: ((i % 5) - 2) * 14,
}));
const CONFETTI = ["#d8f65a", "#ff5a5f", "#ffd166", "#b7a2f2", "#f7f4ff"];

const rupees = (n: number) => `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const india = (local: string) => (local ? `${local.slice(0, 16)}:00+05:30` : "");

function when(start: string, end: string) {
  if (!start) return "";
  if (!end) return `${day(start)} · ${time(start)}`;
  return day(start) === day(end)
    ? `${day(start)} · ${time(start)} to ${time(end)}`
    : `${day(start)}, ${time(start)} to ${day(end)}, ${time(end)}`;
}
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: ZONE });
const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: ZONE }).replace(":00", "").toLowerCase();

function useCountdown(target: string | undefined) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!target || now === null) return null;
  const left = Math.max(0, new Date(target).getTime() - now);
  if (left === 0) return null;
  return [
    ["days", Math.floor(left / 86_400_000)],
    ["hours", Math.floor(left / 3_600_000) % 24],
    ["mins", Math.floor(left / 60_000) % 60],
    ["secs", Math.floor(left / 1000) % 60],
  ] as const;
}

type Done = { status: Signup["status"]; guests: number; amount: number; name: string };

/**
 * The party sign-up page: snow, lights, baubles that ring, a countdown and
 * Dinky in his Santa hat. Guests sign up without an account and pay through
 * Razorpay. Every word is edited in the website editor (Party page); the
 * date, price and spots come from the club event.
 */
export function PartyPage({ content }: { content: PartyContent }) {
  const [party, setParty] = useState<Party | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", email: "", website: "" });
  const [guests, setGuests] = useState(1);
  const [busy, setBusy] = useState<"saving" | "paying" | "confirming" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [rung, setRung] = useState<number[]>([]);
  const button = useRef<HTMLElement | null>(null);
  const link = content.paymentLink.trim();
  const countdown = useCountdown(link ? india(content.startsAt) || undefined : party?.startsAt);
  const dateLine = when(india(content.startsAt), india(content.endsAt)) || content.dateText;
  const price = Number(content.priceText.replace(/[^\d.]/g, ""));

  const load = () =>
    club<Party>(`/public/party${content.eventId ? `?event=${encodeURIComponent(content.eventId)}` : ""}`)
      .then((p) => {
        setParty(p);
        setGuests((g) => Math.max(1, Math.min(g, p.spotsLeft)));
      })
      .catch((e) => setLoadError(e instanceof ClubError ? e.message : "We couldn't load the party. Please try again."));

  useEffect(() => {
    if (content.enabled && !link) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content.enabled, content.eventId, link]);

  const ring = (i: number) => {
    setRung((r) => [...r.filter((n) => n !== i), i]);
    setTimeout(() => setRung((r) => r.filter((n) => n !== i)), 900);
    dinky.request("EXCITED");
  };

  const lookAtButton = () => {
    const at = dinky.anchor()?.getBoundingClientRect();
    const to = button.current?.getBoundingClientRect();
    if (!at || !to) return dinky.hoverStart({ x: 0, y: 2 });
    const dx = to.left + to.width / 2 - (at.left + at.width / 2);
    const dy = to.top + to.height / 2 - (at.top + at.height / 2);
    const scale = 4 / Math.max(Math.hypot(dx, dy), 1);
    dinky.hoverStart({ x: dx * scale, y: dy * scale });
  };

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!party) return;
    setError(null);
    setBusy("saving");
    try {
      const signup = await send<Signup>("/public/party/signups", "POST", {
        eventId: party.id,
        name: form.name,
        phone: form.phone,
        email: form.email,
        guests,
        website: form.website,
      });
      if (signup.status !== "PENDING" || !signup.checkout) {
        finish({ status: signup.status, guests, amount: signup.amount, name: form.name });
        return;
      }
      setBusy("paying");
      const paid = await payWithRazorpay(signup.checkout);
      if (!paid) {
        setBusy(null);
        dinky.request("SAD");
        setError("Payment cancelled. Your spots are held for 30 minutes if you'd like to try again.");
        return;
      }
      setBusy("confirming");
      const confirmed = await send<Signup>(`/public/party/signups/${signup.id}/confirm`, "POST", {
        orderId: paid.razorpay_order_id,
        paymentId: paid.razorpay_payment_id,
        signature: paid.razorpay_signature,
      });
      finish({ status: confirmed.status, guests, amount: confirmed.amount, name: form.name });
    } catch (e) {
      setBusy(null);
      dinky.request("SAD");
      setError(e instanceof ClubError ? e.message : "Something went wrong. Please try again.");
      void load();
    }
  }

  function finish(result: Done) {
    setBusy(null);
    setDone(result);
    dinky.request("CELEBRATE");
    void load();
  }

  const total = (party?.fee ?? 0) * guests;
  const full = party !== null && party.spotsLeft === 0;

  return (
    <main className="xmas relative mx-auto max-w-5xl px-4 pb-20 pt-4 sm:px-6">
      <a href="/" className="mb-4 inline-flex items-center gap-2.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/logo.png" alt="" className="size-9 rounded-full" />
        <span className="font-display font-bold">
          Sync <span className="text-lime">Pickleball</span>
        </span>
      </a>

      <section className="xmas-hero relative overflow-hidden rounded-[2rem] border border-white/10 px-5 pb-10 pt-14 sm:px-10">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          {SNOW.map((f, i) => (
            <span
              key={i}
              className="xmas-flake"
              style={{
                left: `${f.left}%`,
                width: f.size,
                height: f.size,
                animationDuration: `${f.duration}s`,
                animationDelay: `${f.delay}s`,
                ["--drift" as string]: `${f.drift}px`,
              }}
            />
          ))}
        </div>

        <ul className="xmas-lights absolute inset-x-0 top-0 flex justify-between px-3" aria-hidden>
          {Array.from({ length: 18 }, (_, i) => (
            <li key={i} className="xmas-bulb" style={{ ["--bulb" as string]: BULBS[i % BULBS.length], animationDelay: `${(i % 5) * 0.35}s` }} />
          ))}
        </ul>

        {BAUBLES.map((b, i) => (
          <button
            key={i}
            type="button"
            onClick={() => ring(i)}
            aria-label="Ring the bauble"
            className={`xmas-bauble absolute hidden sm:block ${rung.includes(i) ? "xmas-bauble-rung" : ""}`}
            style={{ left: `${b.x}%`, top: 0, ["--line" as string]: `${b.line}px`, ["--ball" as string]: b.color }}
          />
        ))}

        <div className="relative grid items-center gap-6 md:grid-cols-[1.25fr_1fr]">
          <div className="text-center md:text-left">
            {content.kicker && (
              <p className="inline-flex items-center gap-2 rounded-full border border-lime/30 bg-lime/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-lime">
                <span className="size-1.5 rounded-full bg-lime shadow-[0_0_10px_#d8f65a]" /> {content.kicker}
              </p>
            )}
            <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
              {content.title} <span className="xmas-shimmer">{content.titleAccent}</span>
              {content.titleScript && (
                <span className="block font-serif text-5xl font-normal italic text-lilac sm:text-7xl">{content.titleScript}</span>
              )}
            </h1>
            <p className="mx-auto mt-4 max-w-md whitespace-pre-line text-mist/75 md:mx-0">{content.intro}</p>
            {link
              ? dateLine && <p className="mt-5 font-semibold text-cream">{dateLine}</p>
              : party && (
                  <p className="mt-5 font-semibold text-cream">
                    {day(party.startsAt)} · {time(party.startsAt)} to {time(party.endsAt)}
                  </p>
                )}
          </div>

          <div className="relative mx-auto w-44 sm:w-56">
            <div className="xmas-glow absolute inset-x-0 bottom-0 h-24 rounded-full" aria-hidden />
            <button type="button" onClick={() => dinky.request("EXCITED")} aria-label="Say hi to Dinky" className="relative block w-full">
              <DinkyMascot outfit="santa" className="w-full" />
            </button>
            <p className="mt-1 text-center text-xs text-mist/45">Tap Dinky</p>
          </div>
        </div>

        {countdown && (
          <div className="relative mt-8 grid grid-cols-4 gap-2 sm:mx-auto sm:max-w-lg sm:gap-3">
            {countdown.map(([label, n]) => (
              <div key={label} className="rounded-2xl border border-white/10 bg-night/60 px-2 py-3 text-center backdrop-blur">
                <span key={n} className="xmas-tick block font-display text-2xl font-extrabold tabular-nums sm:text-4xl">
                  {String(n).padStart(2, "0")}
                </span>
                <span className="text-[11px] uppercase tracking-widest text-mist/50">{label}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {!content.enabled && (
        <p className="mt-10 text-center text-mist/70">Sign-ups aren&apos;t open yet. Check back soon!</p>
      )}
      {content.enabled && link && (
        <section className="mt-6 grid items-start gap-4 md:grid-cols-[1fr_1.1fr]">
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
            <h2 className="font-display text-lg font-bold">{content.highlightsTitle}</h2>
            <ul className="mt-3 space-y-2.5 text-sm text-mist/80">
              {content.highlights.map((h) => (
                <li key={h.id}>{h.text}</li>
              ))}
            </ul>
          </div>
          <div className="xmas-ticket relative rounded-3xl border border-lime/25 p-5">
            {content.priceText.trim() && (
              <div className="text-center">
                <p className="font-display text-4xl font-extrabold">{price > 0 ? rupees(price) : content.priceText}</p>
                {price > 0 && <p className="mt-1 text-sm text-mist/60">per person</p>}
              </div>
            )}
            <a
              ref={(el) => {
                button.current = el;
              }}
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              onPointerEnter={lookAtButton}
              onPointerLeave={() => dinky.hoverEnd()}
              onClick={() => dinky.request("CELEBRATE")}
              className="xmas-cta mt-5 block w-full rounded-full bg-lime px-6 py-3.5 text-center font-display text-base font-bold text-night no-underline"
            >
              {content.buttonLabel} 🎄
            </a>
            {content.smallPrint && <p className="mt-4 text-center text-xs text-mist/45">{content.smallPrint}</p>}
          </div>
        </section>
      )}
      {content.enabled && !link && !party && !loadError && <p className="mt-10 text-center text-mist/60">Finding the party…</p>}
      {content.enabled && !link && loadError && <p className="mt-10 text-center text-mist/70">{loadError}</p>}

      {party && !link && (
        <section className="mt-6 grid items-start gap-4 md:grid-cols-[1fr_1.1fr]">
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
            <h2 className="font-display text-lg font-bold">{content.highlightsTitle}</h2>
            <ul className="mt-3 space-y-2.5 text-sm text-mist/80">
              {content.highlights.map((h) => (
                <li key={h.id}>{h.text}</li>
              ))}
            </ul>
          </div>

          <div className="xmas-ticket relative rounded-3xl border border-lime/25 p-5">
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-display text-3xl font-extrabold">{party.fee > 0 ? rupees(party.fee) : "Free"}</p>
              <p className="text-sm text-mist/60">{party.fee > 0 ? "per person" : "just sign up"}</p>
            </div>
            <div className="mt-4">
              <div className="flex justify-end text-xs text-mist/60">
                <span className={party.spotsLeft <= 5 ? "font-semibold text-coral" : ""}>
                  {full ? "Full" : `${party.spotsLeft} ${party.spotsLeft === 1 ? "spot" : "spots"} left`}
                </span>
              </div>
            </div>

            {done ? (
              <div className="xmas-unwrap relative mt-5" role="status">
                <div aria-hidden>
                  {Array.from({ length: 18 }, (_, i) => {
                    const angle = (i / 18) * Math.PI * 2;
                    return (
                      <span
                        key={i}
                        className="xmas-confetti"
                        style={{
                          background: CONFETTI[i % CONFETTI.length],
                          ["--dx" as string]: `${Math.cos(angle) * (70 + (i % 3) * 24)}px`,
                          ["--dy" as string]: `${Math.sin(angle) * (50 + (i % 4) * 14) - 30}px`,
                        }}
                      />
                    );
                  })}
                </div>
                <p className="font-display text-xl font-bold text-lime">
                  {content.successTitle} 🎁
                </p>
                <p className="mt-1 text-sm text-mist/75">
                  {done.name.split(" ")[0]}, {done.guests === 1 ? "1 spot" : `${done.guests} spots`}
                  {done.status === "PAID" ? `, ${rupees(done.amount)} paid.` : "."}
                </p>
                <p className="mt-2 text-sm text-mist/75">{content.successBody}</p>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-4 space-y-3">
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your name"
                  autoComplete="name"
                  maxLength={80}
                  className="xmas-input"
                />
                <input
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Mobile number"
                  autoComplete="tel"
                  inputMode="tel"
                  className="xmas-input"
                />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Email (for the receipt, optional)"
                  autoComplete="email"
                  className="xmas-input"
                />
                <input
                  tabIndex={-1}
                  aria-hidden
                  autoComplete="off"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  className="absolute -left-[9999px] h-0 w-0 opacity-0"
                />
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-night/40 px-4 py-2.5">
                  <span className="text-sm text-mist/75">How many people?</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setGuests((g) => Math.max(1, g - 1))}
                      disabled={guests <= 1}
                      aria-label="One fewer"
                      className="grid size-9 place-items-center rounded-full border border-white/15 text-lg disabled:opacity-30"
                    >
                      −
                    </button>
                    <span className="w-5 text-center font-display text-lg font-bold tabular-nums">{guests}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setGuests((g) => Math.min(10, party.spotsLeft, g + 1));
                        dinky.request("EXCITED");
                      }}
                      disabled={guests >= Math.min(10, party.spotsLeft)}
                      aria-label="One more"
                      className="grid size-9 place-items-center rounded-full border border-white/15 text-lg disabled:opacity-30"
                    >
                      +
                    </button>
                  </div>
                </div>
                <button
                  ref={(el) => {
                    button.current = el;
                  }}
                  type="submit"
                  onPointerEnter={lookAtButton}
                  onPointerLeave={() => dinky.hoverEnd()}
                  disabled={busy !== null || full}
                  className="xmas-cta w-full rounded-full bg-lime px-6 py-3.5 font-display text-base font-bold text-night disabled:opacity-50"
                >
                  {full
                    ? "The party is full"
                    : busy === "saving"
                      ? "Saving your spot…"
                      : busy === "paying"
                        ? "Waiting for payment…"
                        : busy === "confirming"
                          ? "Confirming…"
                          : `${content.buttonLabel} 🎄${total > 0 ? ` · ${rupees(total)}` : ""}`}
                </button>
              </form>
            )}

            {error && (
              <p className="mt-3 text-sm text-coral" role="alert">
                {error}
              </p>
            )}
            {party.fee > 0 && content.smallPrint && <p className="mt-4 text-xs text-mist/45">{content.smallPrint}</p>}
          </div>
        </section>
      )}
    </main>
  );
}
