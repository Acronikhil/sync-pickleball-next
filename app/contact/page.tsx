import type { Metadata } from "next";
import { PolicyPage, Section } from "@/components/policy/PolicyPage";
import { business } from "@/lib/business";

export const metadata: Metadata = {
  title: "Contact us | Sync Pickleball",
  description: "Phone, email and address for Sync Pickleball Club & Café in Indore.",
  alternates: { canonical: "/contact/" },
};

export default function ContactPage() {
  return (
    <PolicyPage title="Contact us" intro="Questions about a booking, a payment or an event? We're happy to help.">
      <Section heading="Reach us">
        <ul>
          <li>
            Phone and WhatsApp: <a href={`tel:${business.phone}`} className="text-lime">{business.phone}</a>
          </li>
          <li>
            Email: <a href={`mailto:${business.email}`} className="text-lime">{business.email}</a>
          </li>
          <li>We reply within one working day, usually much sooner.</li>
        </ul>
      </Section>
      <Section heading="Visit us">
        <p>{business.brand}</p>
        <p>{business.address}</p>
        <p>
          <a href={business.map} target="_blank" rel="noopener noreferrer" className="text-lime">
            Get directions on Google Maps
          </a>
        </p>
      </Section>
      <Section heading="Business details">
        <p>
          {business.brand} is run by {business.legalName}, {business.address}.
        </p>
      </Section>
    </PolicyPage>
  );
}
