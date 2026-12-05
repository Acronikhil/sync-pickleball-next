import Link from "next/link";
import type { ClubSection } from "@/lib/content";
import type { ThemeSpec } from "@/lib/themes";
import { RichText } from "../RichText";
import { DinkyFigure } from "../dinky/DinkyFigure";

/** Little pictures for the perk cards, in order: a Dink coin, two friends, a cup. */
const PERK_ICONS = [
  // Dink coin
  <svg key="coin" viewBox="0 0 24 24" className="size-6" aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill="#ffd23f" stroke="#a87b12" strokeWidth="1.5" />
    <circle cx="12" cy="12" r="5.5" fill="none" stroke="#a87b12" strokeWidth="1.2" />
    <path d="M10.5 9.5h2a2.5 2.5 0 0 1 0 5h-2z" fill="none" stroke="#a87b12" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>,
  // two friends
  <svg key="friends" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" />
    <circle cx="16.5" cy="9" r="2.6" />
    <path d="M15.5 14.2c2.6-.3 4.6 1.3 5 4.3" />
  </svg>,
  // cup with a straw
  <svg key="cup" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 8h12l-1.5 12h-9z" />
    <path d="M5 8h14" />
    <path d="M13 8l2-5h3" />
  </svg>,
];

/**
 * "Join Sync Club": why to sign up (Dinks, inviting friends, café orders to
 * your court) and a button into the members area. Added and edited in the
 * site editor like any other section.
 */
export function ClubJoin({ data, outfit }: { data: ClubSection; outfit: ThemeSpec["outfit"] }) {
  const perks = data.perks.filter((p) => p.title.trim() || p.body.trim());

  return (
    <section id={data.id} className="scroll-mt-24 px-4 py-20 sm:px-6 md:py-28">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div data-reveal>
          <h2 className="font-display text-4xl font-bold tracking-tight md:text-6xl">
            <RichText value={data.heading} accentClassName="font-serif font-normal italic tracking-normal text-lime" />
          </h2>
          <p className="mt-6 max-w-md text-lg text-mist/85">{data.body}</p>
          <div className="mt-10 flex items-end gap-5">
            <Link
              href="/club"
              className="inline-flex items-center gap-2 rounded-full bg-lime px-7 py-3.5 font-bold text-night shadow-lg shadow-lime/20 transition hover:brightness-105"
            >
              {data.buttonLabel || "Join Sync Club"} <span aria-hidden="true">→</span>
            </Link>
            <DinkyFigure pose="wave" outfit={outfit} className="block w-20 shrink-0 md:w-24" />
          </div>
        </div>

        {perks.length > 0 && (
          <ul className="grid gap-4">
            {perks.map((perk, index) => (
              <li
                key={perk.id}
                data-reveal={index * 0.08}
                className="flex gap-5 rounded-3xl border border-white/10 bg-gradient-to-r from-court/25 to-white/[0.03] p-6 md:p-7"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/[0.07] text-lilac">
                  {PERK_ICONS[index % PERK_ICONS.length]}
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold tracking-tight text-cream">{perk.title}</h3>
                  <p className="mt-1.5 text-mist/80">{perk.body}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
