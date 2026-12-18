import type { Metadata } from "next";
import { ContactLine, PolicyPage, Section } from "@/components/policy/PolicyPage";
import { business } from "@/lib/business";

export const metadata: Metadata = {
  title: "Shipping and delivery policy | Sync Pickleball",
  description: "How bookings and event places bought from Sync Pickleball are delivered.",
  alternates: { canonical: "/shipping-policy/" },
};

export default function ShippingPolicyPage() {
  return (
    <PolicyPage
      title="Shipping and delivery policy"
      intro="We sell court time, events and coaching that you enjoy at our club. Nothing is shipped."
    >
      <Section heading="No physical shipping">
        <p>
          {business.brand} doesn&apos;t sell or ship goods online. Café food and pro shop items are bought and picked
          up in person at the club.
        </p>
      </Section>
      <Section heading="How your booking is delivered">
        <ul>
          <li>Once your payment goes through, you get a confirmation on screen right away.</li>
          <li>We also send it by WhatsApp, SMS or email within 24 hours.</li>
          <li>Show the confirmation at the front desk when you arrive and you&apos;re good to go.</li>
        </ul>
      </Section>
      <Section heading="Where the service is delivered">
        <p>All services are delivered at our club: {business.address}.</p>
      </Section>
      <Section heading="Didn't get a confirmation?">
        <p>Check your spam folder first. If it isn&apos;t there, get in touch and we&apos;ll sort it out.</p>
        <ContactLine />
      </Section>
    </PolicyPage>
  );
}
