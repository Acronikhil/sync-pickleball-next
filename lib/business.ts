import { siteContent } from "./site-content";

const contact = (icon: string) => siteContent.socials.find((s) => s.icon === icon)?.href ?? "";

/**
 * Business details shown on the policy and contact pages. Razorpay checks these
 * against the account, so the legal name and address must match the KYC papers.
 * Anything in [square brackets] is still to be filled in.
 */
export const business = {
  brand: "Sync Pickleball Club & Café",
  legalName: "[Registered business name, as on PAN or GST]",
  address: "[Full address with PIN code], Indore, Madhya Pradesh, India",
  phone: contact("phone").replace(/^tel:/, ""),
  email: contact("envelope").replace(/^mailto:/, ""),
  map: contact("location"),
  lastUpdated: "18 December 2026",
};

export const policyLinks = [
  { href: "/contact/", label: "Contact us" },
  { href: "/terms/", label: "Terms and conditions" },
  { href: "/privacy/", label: "Privacy policy" },
  { href: "/refund-policy/", label: "Refunds and cancellations" },
  { href: "/shipping-policy/", label: "Shipping and delivery" },
];
