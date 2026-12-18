import { mascotName, partyOf, type BodySection, type SiteContent } from "@/lib/content";
import { Hero } from "./sections/Hero";
import { Marquee } from "./sections/Marquee";
import { Feature } from "./sections/Feature";
import { Trio } from "./sections/Trio";
import { Gallery } from "./sections/Gallery";
import { ClubInfo, hasClubInfo } from "./sections/ClubInfo";
import { ShotPicker, type Shot } from "./sections/ShotPicker";
import { Cta } from "./sections/Cta";
import { SiteNav, type NavLink } from "./SiteNav";
import { SiteFooter } from "./SiteFooter";
import { FestivalBanner } from "./FestivalBanner";
import { EventBanner } from "./party/EventBanner";
import { PartySpotlight } from "./party/PartySpotlight";
import { activeTheme } from "@/lib/themes";

/**
 * Nav links point at the page's own sections, so they keep working as the
 * admin adds, removes or reorders them. Labels are short, fixed names per
 * section kind; section titles are too long for a nav bar.
 */
function navLinks(sections: BodySection[], showInfo: boolean): NavLink[] {
  const features = sections.filter((s) => s.type === "feature");
  const trio = sections.find((s) => s.type === "trio");
  const links: NavLink[] = [];
  if (features[0]) links.push({ href: `#${features[0].id}`, label: "The Club" });
  if (trio) links.push({ href: `#${trio.id}`, label: "Amenities" });
  const gallery = sections.find((s) => s.type === "gallery");
  if (gallery) links.push({ href: `#${gallery.id}`, label: "Gallery" });
  if (features.length > 1) {
    links.push({ href: `#${features[features.length - 1].id}`, label: "Community" });
  }
  if (showInfo) links.push({ href: "#info", label: "Info" });
  links.push({ href: "#visit", label: "Visit" });
  return links;
}

/**
 * Renders the entire page from content. Shared by the public page and the
 * admin's live preview, which is the point: what the admin sees while editing
 * is produced by the same code that builds production.
 */
export function SiteRenderer({ content }: { content: SiteContent }) {
  const { hero, sections } = content;
  const { spec: theme, message } = activeTheme(content);
  const showInfo = hasClubInfo(content.info);
  const party = partyOf(content);
  const bannerRems = (party.enabled && party.banner ? 2.5 : 0) + (message && theme.banner ? 2.6 : 0);

  // "Plan your visit" goes just before the closing booking panel, or last
  // if there isn't one.
  const withInfo = (rendered: React.ReactNode[]) => {
    if (!showInfo) return rendered;
    const info = <ClubInfo key="club-info" info={content.info} />;
    const cta = sections.findIndex((s) => s.type === "cta");
    return cta === -1
      ? [...rendered, info]
      : [...rendered.slice(0, cta), info, ...rendered.slice(cta)];
  };
  const book = hero.buttons.find((b) => b.emphasis === "primary");
  const marqueeWords = hero.heading
    .split(/\s+/)
    .map((word) => word.replace(/[.!,]+$/, ""))
    .filter(Boolean)
    .concat(theme.marquee);

  // One ball per nav destination, plus booking if it has a link.
  const shots: Shot[] = navLinks(sections, showInfo).map((link) => ({ ...link }));
  if (book?.href) shots.push({ label: book.label, href: book.href, newTab: book.newTab });

  // Snapshots for the CTA's corners: the first two feature photos.
  const ctaPhotos = sections.flatMap((s) => (s.type === "feature" ? [s.image] : [])).slice(0, 2);

  let featureCount = 0;
  function renderSection(section: BodySection) {
    switch (section.type) {
      case "feature":
        featureCount += 1;
        return <Feature key={section.id} data={section} index={featureCount} />;
      case "trio":
        return <Trio key={section.id} data={section} />;
      case "gallery":
        return <Gallery key={section.id} data={section} />;
      case "cta":
        return <Cta key={section.id} data={section} photos={ctaPhotos} theme={theme} />;
      default:
        return null;
    }
  }

  return (
    <div
      className="site-root grain"
      // Lets the hero subtract the banner so its buttons stay above the fold.
      style={{ "--banner-h": `${bannerRems}rem` } as React.CSSProperties}
    >
      <a
        href="#play"
        className="sr-only z-[70] rounded-full bg-lime px-4 py-2 font-semibold text-night focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      {party.enabled && party.banner && <EventBanner party={party} />}
      <FestivalBanner theme={theme} message={message} book={book} />
      <SiteNav
        logo={hero.logo}
        links={navLinks(sections, showInfo)}
        book={book}
        party={party.enabled && party.navLink ? party : undefined}
      />
      <main>
        <Hero data={hero} theme={theme} />
        <Marquee words={marqueeWords} colors={theme.ticker} />
        {party.enabled && party.nudge && <PartySpotlight party={party} />}
        <ShotPicker shots={shots} theme={theme} />
        {withInfo(sections.map(renderSection))}
      </main>
      <SiteFooter
        socials={content.socials}
        footer={content.footer}
        logo={hero.logo}
        theme={theme}
        mascotName={mascotName(content)}
      />
    </div>
  );
}
