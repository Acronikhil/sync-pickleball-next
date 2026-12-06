import type { Button, SiteContent } from "./content";

/** Our own booking page. It also links to District and Hudle for anyone who prefers them. */
export const OUR_BOOKING = "/club/book/";

const PARTNER = /^https?:\/\/([a-z0-9-]+\.)*(district\.in|hudle\.in)(\/|$)/i;

/** A Book button that points at District or Hudle opens our booking page instead, in the same tab. */
export function toOurBooking(button: Button): Button {
  if (!PARTNER.test(button.href) || !/book/i.test(button.label)) return button;
  return { ...button, href: OUR_BOOKING, newTab: false };
}

/**
 * The site's content with every "Book Now" sent to our booking page. The
 * content keeps the District and Hudle links as the admin typed them; this
 * only changes where the buttons go on a build that has the club.
 */
export function bookOnOurSite(content: SiteContent): SiteContent {
  return {
    ...content,
    hero: { ...content.hero, buttons: content.hero.buttons.map(toOurBooking) },
    sections: content.sections.map((s) =>
      "buttons" in s && Array.isArray(s.buttons) ? { ...s, buttons: s.buttons.map(toOurBooking) } : s,
    ) as SiteContent["sections"],
  };
}
