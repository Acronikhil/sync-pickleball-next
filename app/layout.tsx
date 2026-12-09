import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Plus_Jakarta_Sans, Unbounded } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/site.config";
import { siteContent } from "@/lib/site-content";

// Headings: Unbounded — round, geometric and sporty, in step with the
// rounded letters of the Sync logo.
const unbounded = Unbounded({
  subsets: ["latin"],
  variable: "--font-unbounded",
  display: "swap",
});

// Body and UI: Plus Jakarta Sans — crisp at small sizes on dark backgrounds.
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

const SHARE_TITLE = "Sync Pickleball Club & Café, Indore";
const SHARE_DESCRIPTION =
  "Indore's first premium pickleball club. Pro-grade courts, a cosy café and a friendly crowd. All levels welcome, book a court today!";
// A new file name whenever the card changes, so WhatsApp and Facebook fetch it again instead of showing their saved copy.
const SHARE_IMAGE = {
  url: "/og/sync-share-2026.jpg",
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "Sync Pickleball Club & Café in Indore: SERVE. RALLY. SYNC. over the purple courts at night, with Dinky the penguin waving",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.site.url),
  // What Google shows: a title under about 60 characters and a description
  // under about 155, both leading with what people search for.
  title: "Sync Pickleball | Pickleball Courts & Café in Indore",
  description:
    "Indore's first premium pickleball club and café. Book pro-grade courts by the hour, meet a friendly crowd and refuel after your game. All levels welcome.",
  keywords: [
    "pickleball club Indore",
    "premium pickleball courts",
    "pickleball cafe",
    "indoor pickleball club",
    "pickleball community",
    "play pickleball",
    "pickleball court booking Indore",
    "pickleball near me",
  ],
  // Off by default on this subdomain — see siteConfig.site.allowIndexing.
  robots: siteConfig.site.allowIndexing
    ? { index: true, follow: true }
    : { index: false, follow: false },
  icons: {
    icon: [
      { url: "/assets/favicon_io_sync/favicon_2.ico", sizes: "any" },
      { url: "/assets/favicon_io_sync/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/assets/favicon_io_sync/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: { url: "/assets/favicon_io_sync/apple-touch-icon.png", sizes: "180x180" },
  },
  alternates: { canonical: "/" },
  applicationName: "Sync Pickleball",
  // What WhatsApp, Instagram, LinkedIn, Facebook and X show when someone
  // shares a link. The card is 1200x630 (the size they all expect) and
  // under 300 KB, which WhatsApp needs before it shows a big preview.
  openGraph: {
    type: "website",
    siteName: "Sync Pickleball",
    locale: "en_IN",
    url: "/",
    title: SHARE_TITLE,
    description: SHARE_DESCRIPTION,
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: SHARE_TITLE,
    description: SHARE_DESCRIPTION,
    images: [SHARE_IMAGE],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0d0820",
};

/**
 * Business details for search engines (rich results, Maps panel). Contact
 * fields come from the footer's contact links, so editing those in /admin
 * keeps this in step.
 */
function organizationSchema() {
  const href = (icon: string) =>
    siteContent.socials.find((s) => s.icon === icon)?.href ?? "";
  const phone = href("phone").replace(/^tel:/, "");
  const email = href("envelope").replace(/^mailto:/, "");
  const instagram = href("instagram").split("?")[0];
  const map = href("location");
  const photo = siteContent.hero.background?.src;
  const hours = hoursSchema();

  return {
    "@context": "https://schema.org",
    "@type": "SportsActivityLocation",
    name: "Sync Pickleball Club & Café",
    description: siteContent.hero.body,
    url: `${siteConfig.site.url}/`,
    logo: `${siteConfig.site.url}/assets/logo.png`,
    ...(photo ? { image: `${siteConfig.site.url}${photo}` } : {}),
    ...(phone ? { telephone: phone } : {}),
    ...(email ? { email } : {}),
    ...(map ? { hasMap: map } : {}),
    ...(instagram ? { sameAs: [instagram] } : {}),
    address: {
      "@type": "PostalAddress",
      addressLocality: "Indore",
      addressRegion: "Madhya Pradesh",
      addressCountry: "IN",
    },
    sport: "Pickleball",
    priceRange: "₹₹",
    ...(hours.length ? { openingHoursSpecification: hours } : {}),
  };
}

/**
 * Club info hours as schema.org rows, once they're turned on in the editor.
 * A row reads like "Mon to Fri" / "6 am to 11 pm"; rows that can't be read are left out.
 */
function hoursSchema() {
  const hours = siteContent.info?.hours;
  if (!hours?.enabled) return [];
  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const short = DAYS.map((d) => d.slice(0, 3).toLowerCase());
  const to24 = (h: string, min: string | undefined, ap: string | undefined) => {
    let hh = Number(h);
    if (ap) hh = (hh % 12) + (ap.toLowerCase() === "pm" ? 12 : 0);
    return `${String(hh).padStart(2, "0")}:${min ?? "00"}`;
  };
  const out: { "@type": string; dayOfWeek: string[]; opens: string; closes: string }[] = [];
  for (const row of hours.rows) {
    const t = row.value.match(/(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?\D+?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/i);
    if (!t) continue;
    const label = row.label.toLowerCase();
    let days = DAYS;
    const range = label.match(/(mon|tue|wed|thu|fri|sat|sun)[a-z]*\s*(?:to|-)\s*(mon|tue|wed|thu|fri|sat|sun)/);
    if (range) {
      const a = short.indexOf(range[1]);
      const b = short.indexOf(range[2]);
      days = a <= b ? DAYS.slice(a, b + 1) : [...DAYS.slice(a), ...DAYS.slice(0, b + 1)];
    } else {
      const one = short.findIndex((d) => label.startsWith(d));
      if (one >= 0) days = [DAYS[one]];
    }
    out.push({ "@type": "OpeningHoursSpecification", dayOfWeek: days, opens: to24(t[1], t[2], t[3]), closes: to24(t[4], t[5], t[6]) });
  }
  return out;
}

/** Runs before paint so scroll-reveal elements never flash. See globals.css. */
const motionFlag = `if(!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("js")`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${unbounded.variable} ${jakarta.variable} ${instrument.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionFlag }} />
        {/* Anonymous visit counter for dubeynikhil.in's admin dashboard (no personal data).
            The website editor under /admin is not counted. */}
        <script defer src="https://dubeynikhil.in/t.js" data-app="sync" data-skip="/admin*" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationSchema()),
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
