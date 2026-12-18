import type { Metadata } from "next";
import { ContactLine, PolicyPage, Section } from "@/components/policy/PolicyPage";
import { business } from "@/lib/business";

export const metadata: Metadata = {
  title: "Terms and conditions | Sync Pickleball",
  description: "The terms for booking courts, events and buying from Sync Pickleball Club & Café.",
  alternates: { canonical: "/terms/" },
};

export default function TermsPage() {
  return (
    <PolicyPage
      title="Terms and conditions"
      intro={`These terms cover www.syncpickleball.com and everything you book or buy from ${business.brand}. By using the site or paying us, you agree to them.`}
    >
      <Section heading="Who we are">
        <p>
          {business.brand} is registered as {business.legalName}, {business.address}. When these terms say
          &quot;Sync&quot;, &quot;we&quot; or &quot;us&quot;, they mean this business.
        </p>
      </Section>
      <Section heading="What we offer">
        <p>
          We run pickleball courts, coaching, events and tournaments, a café and a small pro shop at our club in
          Indore. Everything is used or picked up in person at the club. We don&apos;t sell or ship goods online.
        </p>
      </Section>
      <Section heading="Bookings and payments">
        <ul>
          <li>Prices are in Indian rupees and include taxes unless we say otherwise.</li>
          <li>A booking is confirmed once the payment goes through and you get a confirmation from us.</li>
          <li>
            Online payments are handled by Razorpay. We never see or store your card or bank details.
          </li>
          <li>
            Some courts can also be booked through District or Hudle. Those bookings follow that app&apos;s own terms
            as well as these.
          </li>
          <li>Please arrive on time. Slots end at the booked time so the next players can start.</li>
        </ul>
      </Section>
      <Section heading="At the club">
        <ul>
          <li>Wear non-marking sports shoes on the courts.</li>
          <li>Play safely and look after the courts, nets and equipment. Damage you cause may be charged.</li>
          <li>Children under 12 need an adult with them.</li>
          <li>Pickleball is a sport and injuries can happen. You play at your own risk.</li>
          <li>We may refuse entry or end a session for unsafe or abusive behaviour, without a refund.</li>
          <li>We aren&apos;t responsible for personal belongings left at the club.</li>
        </ul>
      </Section>
      <Section heading="Changes and cancellations">
        <p>
          Cancellations and refunds are covered in our{" "}
          <a href="/refund-policy/" className="text-lime">refund and cancellation policy</a>. If we have to close a
          court for weather, repairs or an event, we&apos;ll move your booking or refund you in full.
        </p>
      </Section>
      <Section heading="Photos">
        <p>
          We sometimes take photos and videos at the club and at events for our social media. If you&apos;d rather not
          appear, tell our staff or write to us and we&apos;ll take it down.
        </p>
      </Section>
      <Section heading="Liability">
        <p>
          We do our best to keep the site and bookings running smoothly, but we can&apos;t promise they&apos;ll never
          have errors or downtime. Our liability for any booking is limited to the amount you paid for it.
        </p>
      </Section>
      <Section heading="Law and disputes">
        <p>
          These terms follow the laws of India. Any dispute will be handled by the courts in Indore, Madhya Pradesh.
        </p>
      </Section>
      <Section heading="Changes to these terms">
        <p>We may update these terms from time to time. The date at the top shows the latest version.</p>
      </Section>
      <Section heading="Questions">
        <ContactLine />
      </Section>
    </PolicyPage>
  );
}
