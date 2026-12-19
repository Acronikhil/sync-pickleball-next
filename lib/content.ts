/**
 * The content model behind the whole site.
 *
 * `content/site.json` is the single source of truth: the public pages render
 * from it at build time, and /admin edits it and commits it back to the repo.
 * Keep this file and the JSON in sync — the admin editor is generated from
 * these types, so adding a field here is how you make it editable.
 */

import type { ScheduledTheme, ThemeName } from "./themes";

export const ICON_NAMES = [
  "none",
  "arrow-right",
  "arrow-down",
  "instagram",
  "phone",
  "envelope",
  "location",
] as const;

export type IconName = (typeof ICON_NAMES)[number];

export interface ImageRef {
  /** Site-root-relative path, e.g. /assets/images/image01.jpg */
  src: string;
  alt: string;
}

export interface Button {
  id: string;
  label: string;
  /** Empty string renders an inert button, matching the original markup. */
  href: string;
  icon: IconName;
  newTab: boolean;
  /** "primary" adds the lighter `active` treatment used by Book Now. */
  emphasis: "primary" | "secondary";
}

export interface HeroSection {
  id: string;
  type: "hero";
  logo: ImageRef;
  /**
   * Full-bleed photo behind the header. Optional because content committed
   * before this field existed doesn't have it.
   */
  background?: ImageRef;
  heading: string;
  body: string;
  buttons: Button[];
}

export interface FeatureSection {
  id: string;
  type: "feature";
  image: ImageRef;
  imageSide: "left" | "right";
  title: string;
  body: string;
  buttons: Button[];
}

export interface TrioCard {
  id: string;
  image: ImageRef;
  /** Supports the mini rich-text format — see formatRichText(). */
  title: string;
  body: string;
}

export interface TrioSection {
  id: string;
  type: "trio";
  cards: TrioCard[];
}

export interface CtaSection {
  id: string;
  type: "cta";
  /** Supports the mini rich-text format — see formatRichText(). */
  heading: string;
  body: string;
  buttons: Button[];
}

export interface GalleryImage {
  id: string;
  image: ImageRef;
  caption: string;
}

export interface GallerySection {
  id: string;
  type: "gallery";
  /** Supports the mini rich-text format — see formatRichText(). */
  heading: string;
  body: string;
  images: GalleryImage[];
}

export type BodySection =
  | FeatureSection
  | TrioSection
  | GallerySection
  | CtaSection;
export type SectionType = BodySection["type"];
export type AnySection = HeroSection | BodySection;

export interface SocialLink {
  id: string;
  icon: IconName;
  href: string;
  /** Accessible label — not rendered visually, the icon is. */
  label: string;
}

export interface FooterContent {
  copyright: string;
  /** Ignored. The site credit is fixed in code (see SiteFooter) so it can't be edited. */
  creditPrefix?: string;
  creditName?: string;
  creditHref?: string;
}

/** One line of a two-column list: "Mon to Fri" / "6 am to 11 pm", "Cold coffee" / "₹180". */
export interface InfoRow {
  id: string;
  label: string;
  value: string;
}

export interface Review {
  id: string;
  quote: string;
  name: string;
  /** 1 to 5 stars. */
  rating: number;
}

/**
 * Practical details for visitors. Every block starts switched off and empty:
 * the site only shows what the club has filled in and turned on.
 */
export interface ClubInfo {
  hours: { enabled: boolean; rows: InfoRow[] };
  prices: { enabled: boolean; note: string; rows: InfoRow[] };
  menu: { enabled: boolean; rows: InfoRow[] };
  reviews: { enabled: boolean; items: Review[] };
}

export const DEFAULT_MASCOT_NAME = "Dinky";

/** The penguin's name, falling back to Dinky. */
export function mascotName(content: { mascot?: { name: string } }): string {
  return content.mascot?.name.trim() || DEFAULT_MASCOT_NAME;
}

export function emptyClubInfo(): ClubInfo {
  return {
    hours: { enabled: false, rows: [] },
    prices: { enabled: false, note: "", rows: [] },
    menu: { enabled: false, rows: [] },
    reviews: { enabled: false, items: [] },
  };
}

/**
 * The party sign-up page (/christmas). Dates, price and spots come from the
 * club event it's linked to, so they're edited at Front desk, Events.
 */
export interface PartyContent {
  enabled: boolean;
  /** A small "save your spot" card on the home page that links here. */
  nudge: boolean;
  nudgeText: string;
  /** A link in the site's top bar, marked "Upcoming" or "Live now". */
  navLink: boolean;
  navLabel: string;
  /** A strip above the top bar, marked the same way. */
  banner: boolean;
  bannerText: string;
  kicker: string;
  title: string;
  /** The coloured word in the title. */
  titleAccent: string;
  /** The handwritten line under the title. */
  titleScript: string;
  intro: string;
  highlightsTitle: string;
  highlights: { id: string; text: string }[];
  buttonLabel: string;
  successTitle: string;
  successBody: string;
  smallPrint: string;
  /** Leave empty to use the first open event with "Christmas" in its title. */
  eventId: string;
  /**
   * A Razorpay Payment Page link. When set, the button opens it and the page
   * shows the date and price below instead of asking the club API.
   */
  paymentLink: string;
  dateText: string;
  priceText: string;
  /** India time, "2026-12-25T19:00". Drives the date line and the countdown. */
  startsAt: string;
  endsAt: string;
}

export function defaultParty(): PartyContent {
  return {
    enabled: false,
    nudge: true,
    nudgeText: "Christmas party at Sync. Save your spot!",
    navLink: true,
    navLabel: "Christmas party",
    banner: true,
    bannerText: "The Sync Christmas Party. Save your spot!",
    kicker: "Sync Pickleball presents",
    title: "The Sync",
    titleAccent: "Christmas",
    titleScript: "Party",
    intro:
      "Fun games under the lights, music, the café's Christmas specials and a Secret Santa round. Bring your paddle and your best festive outfit.",
    highlightsTitle: "What's in the stocking",
    highlights: [
      { id: "hl-1", text: "🎄 Christmas mixer games for every level" },
      { id: "hl-2", text: "🎅 Secret Santa and a best-dressed prize" },
      { id: "hl-3", text: "☕ Hot chocolate and festive bites from the café" },
      { id: "hl-4", text: "🎶 Music and lights on the courts" },
    ],
    buttonLabel: "Save my spot",
    successTitle: "You're on the list!",
    successBody: "We've saved your spots. Show your name at the desk on the night. See you there!",
    smallPrint: "Payments are handled securely by Razorpay. UPI, cards and netbanking all work.",
    eventId: "",
    paymentLink: "",
    dateText: "",
    priceText: "",
    startsAt: "",
    endsAt: "",
  };
}

export type EventStage = "upcoming" | "live" | "over";

const indiaTime = (local: string) => Date.parse(`${local.slice(0, 16)}:00+05:30`);

/** Without a usable end time the party runs to the end of its day. */
export function eventStage(party: PartyContent, now: number): EventStage {
  if (!party.startsAt) return "upcoming";
  const start = indiaTime(party.startsAt);
  const set = party.endsAt ? indiaTime(party.endsAt) : 0;
  const end = set > start ? set : indiaTime(`${party.startsAt.slice(0, 10)}T23:59`);
  if (now < start) return "upcoming";
  return now < end ? "live" : "over";
}

/** Saved party content with any newer fields filled in. */
export function partyOf(content: { party?: Partial<PartyContent> }): PartyContent {
  return { ...defaultParty(), ...content.party };
}

export interface SiteContent {
  /** Bumped when the shape changes, so old drafts can be detected. */
  version: number;
  hero: HeroSection;
  sections: BodySection[];
  socials: SocialLink[];
  footer: FooterContent;
  cursor: {
    enabled: boolean;
    /** Left over from the old pickleball cursor; no longer rendered. */
    image: string;
  };
  /**
   * Festival theme (see lib/themes.ts). Optional because content saved before
   * it existed doesn't have it. `message` is the banner text; empty means the
   * theme's default.
   */
  theme?: {
    name: ThemeName;
    message: string;
  };
  /** The penguin mascot. Optional: older content has none (it's then Dinky). */
  mascot?: {
    name: string;
  };
  /** Hours, prices, menu and reviews. Optional: older content has none. */
  info?: ClubInfo;
  /** Festivals booked for date ranges; they override `theme` while live. */
  themeSchedule?: ScheduledTheme[];
  /** The party sign-up page. Optional: older content has none. */
  party?: PartyContent;
  /** Superseded by `theme` ("christmas"); still read from older content. */
  snow?: {
    enabled: boolean;
  };
}

/* ------------------------------------------------------------------ *
 * Mini rich-text format
 *
 * Headings on this site mix weights and line breaks inside a single
 * string ("Indoor Comfort," is half light). Rather than hand the admin a
 * raw HTML box, titles use two rules:
 *
 *   newline   -> line break
 *   _text_    -> lighter weight
 *
 * formatRichText() turns that into plain data; the renderer builds React
 * nodes from it, so nothing is ever injected as HTML.
 * ------------------------------------------------------------------ */

export interface RichTextToken {
  text: string;
  light: boolean;
}

/** Splits a rich-text string into lines of weight-tagged tokens. */
export function formatRichText(value: string): RichTextToken[][] {
  return value.split("\n").map((line) =>
    line
      .split(/(_[^_]+_)/g)
      .filter((part) => part.length > 0)
      .map((part) =>
        part.startsWith("_") && part.endsWith("_") && part.length > 1
          ? { text: part.slice(1, -1), light: true }
          : { text: part, light: false }
      )
  );
}

/** Creates the short unique ids used for sections, cards and buttons. */
export function createId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

/** A blank section of the given type, used by the admin's "Add section" menu. */
export function createSection(type: SectionType): BodySection {
  switch (type) {
    case "feature":
      return {
        id: createId("feature"),
        type: "feature",
        image: { src: "/assets/images/image01.jpg", alt: "" },
        imageSide: "left",
        title: "New section title",
        body: "Describe this part of the club.",
        buttons: [],
      };
    case "trio":
      return {
        id: createId("trio"),
        type: "trio",
        cards: [1, 2, 3].map((n) => ({
          id: createId("card"),
          image: { src: `/assets/images/image0${n + 2}.jpg`, alt: "" },
          title: `Card ${n}`,
          body: "Say something short and punchy.",
        })),
      };
    case "gallery":
      return {
        id: createId("gallery"),
        type: "gallery",
        heading: "Inside _Sync_",
        body: "Take a look around.",
        images: [1, 2, 3].map((n) => ({
          id: createId("photo"),
          image: { src: `/assets/images/image0${n}.jpg`, alt: "" },
          caption: `Photo ${n}`,
        })),
      };
    case "cta":
      return {
        id: createId("cta"),
        type: "cta",
        heading: "Ready to play?",
        body: "Grab your spot now!",
        buttons: [
          {
            id: createId("btn"),
            label: "Book Now",
            href: "https://hudle.in/venues/sync-pickleball-club-and-cafe-indore/649928",
            icon: "arrow-right",
            newTab: true,
            emphasis: "primary",
          },
        ],
      };
  }
}

/** A blank button, used by the admin's "Add button" control. */
export function createButton(): Button {
  return {
    id: createId("btn"),
    label: "New button",
    href: "",
    icon: "arrow-right",
    newTab: false,
    emphasis: "secondary",
  };
}
