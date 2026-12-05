"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { InfoRow } from "@/lib/content";
import { API_BASE, type Menu } from "@/lib/club/api";
import { clock } from "@/lib/club/time";
import { DietMark } from "@/components/club/DietMark";

/** Items shown per category on the homepage. The rest are a tap away in the café. */
const PER_CATEGORY = 4;

/**
 * The café menu card, read live from Sync Club: what the kitchen actually has,
 * at today's prices, with sold-out items marked. If the menu can't be loaded
 * it falls back to the lines typed in the editor, and to a link to the café
 * when there are none.
 */
export function LiveMenuCard({ fallback, className = "" }: { fallback: InfoRow[]; className?: string }) {
  const [menu, setMenu] = useState<Menu | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(`${API_BASE}/public/menu`)
      .then((res) => (res.ok ? (res.json() as Promise<Menu>) : Promise.reject(res.status)))
      .then((m) => live && setMenu(m))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const categories = menu?.categories.filter((c) => c.active && c.items.some((i) => i.active)) ?? [];

  return (
    <div className={`flex flex-col rounded-3xl border border-white/10 bg-white/[0.04] p-6 md:p-8 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-display text-lg font-bold tracking-tight text-lilac">Café menu</h3>
        {menu && (
          <span className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${menu.openNow ? "bg-lime/15 text-lime" : "bg-white/10 text-mist/70"}`}>
            <span className={`size-1.5 rounded-full ${menu.openNow ? "bg-lime" : "bg-mist/50"}`} aria-hidden />
            {menu.openNow ? `Open till ${clock(menu.closes)}` : `Opens ${clock(menu.opens)}`}
          </span>
        )}
      </div>

      {!menu && !failed && (
        <div className="mt-5 space-y-3" aria-label="Loading the menu">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-5 animate-pulse rounded bg-white/[0.06]" />
          ))}
        </div>
      )}

      {failed && fallback.length > 0 && (
        <dl className="mt-5 divide-y divide-white/8">
          {fallback.map((row) => (
            <div key={row.id} className="flex items-baseline justify-between gap-4 py-3">
              <dt className="text-mist/80">{row.label}</dt>
              <dd className="shrink-0 font-semibold text-cream">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {failed && fallback.length === 0 && (
        <p className="mt-5 text-mist/70">Coffee, coolers and bites, made fresh while you play. See what&apos;s on today in the café.</p>
      )}

      {categories.map((category) => {
        const items = category.items.filter((i) => i.active);
        return (
          <div key={category.id} className="mt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-mist/50">{category.name}</p>
            <ul className="mt-1 divide-y divide-white/8">
              {items.slice(0, PER_CATEGORY).map((item) => (
                <li key={item.id} className={`flex items-center justify-between gap-4 py-2.5 ${item.inStock ? "" : "opacity-50"}`}>
                  <span className="flex min-w-0 items-center gap-2 text-mist/85">
                    <DietMark diet={item.diet} />
                    <span className="truncate">{item.name}</span>
                    {!item.inStock && <span className="shrink-0 text-xs text-coral">Sold out</span>}
                  </span>
                  <span className="shrink-0 font-semibold text-cream">₹{item.price}</span>
                </li>
              ))}
            </ul>
            {items.length > PER_CATEGORY && (
              <p className="mt-1 text-sm text-mist/50">and {items.length - PER_CATEGORY} more</p>
            )}
          </div>
        );
      })}

      <Link
        href="/club/cafe"
        className="mt-6 inline-flex items-center justify-center gap-2 self-start rounded-full bg-lime px-5 py-2.5 text-sm font-bold text-night transition hover:brightness-105"
      >
        Order from the café <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}
