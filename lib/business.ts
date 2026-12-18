import { siteContent } from "./site-content";

const contact = (icon: string) => siteContent.socials.find((s) => s.icon === icon)?.href ?? "";

/** Razorpay checks these against the account, so keep them matching the GST registration. */
export const business = {
  brand: "Sync Pickleball Club & Café",
  legalName: "Sync Pickleball Club and Cafe",
  address:
    "Opposite Raunak Pratham Paradise, Mitra Bandhu Nagar, Kanadia Main Rd, Vaibhav Nagar Sector A, Indore, Madhya Pradesh 452016, India",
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
