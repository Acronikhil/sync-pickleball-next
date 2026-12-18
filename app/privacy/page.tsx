import type { Metadata } from "next";
import { ContactLine, PolicyPage, Section } from "@/components/policy/PolicyPage";
import { business } from "@/lib/business";

export const metadata: Metadata = {
  title: "Privacy policy | Sync Pickleball",
  description: "What personal data Sync Pickleball collects, why, and how we keep it safe.",
  alternates: { canonical: "/privacy/" },
};

export default function PrivacyPage() {
  return (
    <PolicyPage
      title="Privacy policy"
      intro={`This explains what ${business.brand} (registered as ${business.legalName}) collects about you, why, and what you can ask us to do with it.`}
    >
      <Section heading="What we collect">
        <ul>
          <li>Your name, phone number and email when you book, sign up for an event or contact us.</li>
          <li>Booking and payment records, such as the date, amount and payment reference.</li>
          <li>
            Anonymous visit counts for this website. We don&apos;t use advertising cookies or track you across other
            sites.
          </li>
        </ul>
      </Section>
      <Section heading="Payments">
        <p>
          Online payments go through Razorpay. Your card, UPI or bank details go straight to them and we never see or
          store them. Razorpay&apos;s own privacy policy applies to that information.
        </p>
      </Section>
      <Section heading="How we use it">
        <ul>
          <li>To confirm and manage your bookings and event places.</li>
          <li>To contact you about a booking, a change or a refund.</li>
          <li>To keep accounts and tax records, as the law requires.</li>
          <li>To send updates about events, only if you&apos;ve asked for them. You can stop them any time.</li>
        </ul>
      </Section>
      <Section heading="Who we share it with">
        <p>
          We don&apos;t sell your data. We share it only with the services we need to run the club, such as Razorpay
          for payments and booking apps like District or Hudle if you book through them, or when the law requires it.
        </p>
      </Section>
      <Section heading="How long we keep it">
        <p>
          We keep booking and payment records for as long as tax law asks (usually eight years) and other details only
          while you&apos;re an active player or until you ask us to delete them.
        </p>
      </Section>
      <Section heading="Your choices">
        <p>
          You can ask to see, correct or delete the details we hold about you. Write to us and we&apos;ll reply within
          30 days.
        </p>
      </Section>
      <Section heading="Questions">
        <ContactLine />
      </Section>
    </PolicyPage>
  );
}
