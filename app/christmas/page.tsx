import type { Metadata } from "next";
import { PartyPage } from "@/components/party/PartyPage";
import { DinkyDirector } from "@/components/dinky/DinkyDirector";
import { defaultParty } from "@/lib/content";
import { siteContent } from "@/lib/site-content";

const party = siteContent.party ?? defaultParty();

export const metadata: Metadata = {
  title: `${[party.title, party.titleAccent, party.titleScript].filter(Boolean).join(" ")} | Sync Pickleball`,
  description: party.intro,
  alternates: { canonical: "/christmas/" },
};

export default function ChristmasPage() {
  return (
    <div className="site-root grain min-h-svh">
      <PartyPage content={party} />
      <DinkyDirector />
    </div>
  );
}
