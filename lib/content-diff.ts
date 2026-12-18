import type { SiteContent } from "./content";

/**
 * What a publish changes, in plain words, for the change history:
 * "Changed the header text and its buttons", "Added a gallery section".
 * Compares the content as it was when the editor opened with what's being
 * published. Short on purpose: it names the parts, not every letter.
 */
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const HERO_PARTS: Record<string, string> = {
  heading: "heading",
  body: "text",
  buttons: "buttons",
  background: "photo",
  logo: "logo",
};

const KIND: Record<string, string> = {
  feature: "feature",
  trio: "amenities",
  gallery: "gallery",
  cta: "booking panel",
  marquee: "scrolling banner",
  club: "club",
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function sectionName(s: any): string {
  const title = String(s.heading ?? s.title ?? "").replace(/[_*\n]+/g, " ").trim();
  const kind = KIND[s.type] ?? s.type;
  return title ? `the ${kind} section "${title.length > 40 ? title.slice(0, 40) + "…" : title}"` : `a ${kind} section`;
}

export function describeChanges(before: SiteContent, after: SiteContent, photos: number): { summary: string; details: string[] } {
  const details: string[] = [];

  const hero = Object.keys({ ...before.hero, ...after.hero }).filter(
    (k) => !same((before.hero as never)[k], (after.hero as never)[k]),
  );
  if (hero.length) details.push(`Changed the header: ${[...new Set(hero.map((k) => HERO_PARTS[k] ?? k))].join(", ")}`);

  const oldById = new Map(before.sections.map((s) => [s.id, s]));
  const newById = new Map(after.sections.map((s) => [s.id, s]));
  for (const s of after.sections) {
    const old = oldById.get(s.id);
    if (!old) details.push(`Added ${sectionName(s)}`);
    else if (!same(old, s)) details.push(`Changed ${sectionName(s)}`);
  }
  for (const s of before.sections) if (!newById.has(s.id)) details.push(`Removed ${sectionName(s)}`);
  const kept = after.sections.filter((s) => oldById.has(s.id)).map((s) => s.id);
  const was = before.sections.filter((s) => newById.has(s.id)).map((s) => s.id);
  if (!same(kept, was)) details.push("Moved sections around");

  const parts: [keyof SiteContent, string][] = [
    ["info", "club info (hours, prices, menu, reviews)"],
    ["theme", "festival theme"],
    ["socials", "social links"],
    ["footer", "footer"],
    ["mascot", "penguin's name"],
    ["party", "party page"],
    ["cursor", "cursor"],
  ];
  for (const [key, label] of parts) if (!same(before[key], after[key])) details.push(`Changed the ${label}`);
  // Anything else (newer parts of the content) still counts as a change.
  const known = new Set(["version", "hero", "sections", ...parts.map(([k]) => k)]);
  const other = Object.keys({ ...before, ...after }).filter(
    (k) => !known.has(k) && !same((before as never)[k], (after as never)[k]),
  );
  if (other.length) details.push(`Changed ${other.join(", ")}`);
  if (photos > 0) details.push(`Uploaded ${photos} photo${photos === 1 ? "" : "s"}`);

  const summary =
    details.length === 0 ? "Website update" : details.length === 1 ? details[0] : `${details[0]} and ${details.length - 1} more change${details.length === 2 ? "" : "s"}`;
  return { summary, details };
}
