import type { Metadata } from "next";
import { ContactLine, PolicyPage, Section } from "@/components/policy/PolicyPage";

export const metadata: Metadata = {
  title: "Refund and cancellation policy | Sync Pickleball",
  description: "How to cancel a court booking or event place at Sync Pickleball, and when you get your money back.",
  alternates: { canonical: "/refund-policy/" },
};

export default function RefundPolicyPage() {
  return (
    <PolicyPage
      title="Refund and cancellation policy"
      intro="Plans change. Here's how cancelling works and when you get your money back."
    >
      <Section heading="Court bookings">
        <ul>
          <li>Cancel at least 6 hours before your slot and you get a full refund.</li>
          <li>Cancellations within 6 hours of the slot, and no-shows, aren&apos;t refunded.</li>
          <li>You can ask to move your booking to another free slot instead, at no extra cost.</li>
          <li>
            Bookings made on District or Hudle are cancelled and refunded through that app, under its own rules.
          </li>
        </ul>
      </Section>
      <Section heading="Events, tournaments and coaching">
        <ul>
          <li>Cancel at least 48 hours before the start and you get a full refund.</li>
          <li>After that we can&apos;t refund, but you can pass your place to a friend. Just tell us their name.</li>
        </ul>
      </Section>
      <Section heading="If we cancel">
        <p>
          If we cancel a booking or an event for any reason, such as weather, repairs or too few players, you get a
          full refund or a new slot, whichever you prefer.
        </p>
      </Section>
      <Section heading="Café and pro shop">
        <p>
          Café orders are made fresh, so they can&apos;t be refunded once prepared. If something is wrong with your
          order, tell our staff right away and we&apos;ll make it right. Unused pro shop items can be exchanged within
          7 days with the bill.
        </p>
      </Section>
      <Section heading="How refunds are paid">
        <ul>
          <li>Refunds go back to the card, UPI or account you paid from.</li>
          <li>We start the refund within 2 working days of the cancellation.</li>
          <li>It then takes 5 to 7 working days to show up, depending on your bank.</li>
        </ul>
      </Section>
      <Section heading="How to cancel">
        <ContactLine />
        <p>Please share your name, the date and time of your booking, and your payment reference if you have it.</p>
      </Section>
    </PolicyPage>
  );
}
