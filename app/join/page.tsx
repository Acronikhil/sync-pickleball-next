import type { Metadata } from 'next'
import { InviteNote } from '@/components/club/InviteNote'
import { Penguin } from '@/components/Penguin'
import { SiteFooter } from '@/components/SiteFooter'
import { mascotName } from '@/lib/content'
import { siteContent } from '@/lib/site-content'
import { activeTheme } from '@/lib/themes'

export const metadata: Metadata = {
  title: 'Join Sync Club | Earn chips every time you play',
  description:
    'Sync Club is free. Earn Sync Chips on every game you play at Sync Pickleball, Indore, whether you book with us, District or Hudle. Spend them on courts or at the café.',
  alternates: { canonical: '/join/' },
}

const PERKS = [
  ['🎾', 'Chips on every game', 'Book with us, on District or on Hudle. Every game you play earns Sync Chips. 1 chip is worth ₹1.'],
  ['☕', 'Spend them your way', 'Use chips for up to half of your next court, or for anything at the café, even ordered straight to your court.'],
  ['🤝', 'Bring your friends', 'Share your link. When a friend plays their first game, they get 100 chips and you get 200.'],
  ['🎂', 'Birthday treats', "Tell us your birthday once and we'll make your birthday week a little sweeter."],
] as const

const STEPS = [
  ['Sign in with Google', 'It takes ten seconds. Your Google account becomes your Sync Club account.'],
  ['Add your name, number and birthday', 'So the desk can find your bookings and we can spoil you on your birthday.'],
  ['Play and watch the chips roll in', 'Your welcome chips arrive with your first game. Then every game adds more.'],
] as const

/** The public page that explains Sync Club. Invite links land here. */
export default function JoinPage() {
  const { spec: theme } = activeTheme(siteContent)
  return (
    <div className="site-root grain min-h-svh">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <a href="/" className="flex items-center gap-3" aria-label="Sync Pickleball home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={siteContent.hero.logo.src} alt={siteContent.hero.logo.alt} className="size-11 rounded-full" />
          <span className="font-display text-lg font-bold">Sync<span className="text-lilac">.</span></span>
        </a>
        <a href="/club/" className="rounded-xl bg-lime px-5 py-2.5 text-sm font-semibold text-night transition-transform hover:-translate-y-0.5">
          Sign in
        </a>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-8 lg:grid-cols-[1.2fr_1fr] lg:pt-16">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-lime">Sync Club · free to join</p>
            <h1 className="mt-4 font-display text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl">
              Every game <span className="font-serif text-6xl font-normal italic text-lilac sm:text-7xl">pays you back.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-mist/80">
              Earn Sync Chips each time you play at Indore&apos;s first premium pickleball club, then spend them on courts or at the café.
            </p>
            <InviteNote />
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="/club/" className="rounded-xl bg-lime px-6 py-3.5 font-semibold text-night transition-transform hover:-translate-y-0.5">
                Join with Google
              </a>
              <a href="/" className="rounded-xl border border-white/15 px-6 py-3.5 font-semibold text-cream hover:border-white/35">
                See the club
              </a>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-sm">
            <div className="absolute inset-0 -z-10 rounded-full bg-court/40 blur-3xl" />
            <div className="rounded-[2rem] border border-white/10 bg-gradient-to-br from-court via-[#5537a8] to-plum p-7 shadow-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-mist/80">Sync Chips</p>
              <p className="mt-2 font-display text-7xl font-extrabold text-lime">340</p>
              <p className="mt-1 text-sm text-mist/80">= ₹340 off courts or café</p>
              <ul className="mt-6 space-y-2 text-sm text-mist/85">
                <li className="flex justify-between"><span>Game played</span><span className="font-semibold text-lime">+40</span></li>
                <li className="flex justify-between"><span>Friend bonus</span><span className="font-semibold text-lime">+200</span></li>
                <li className="flex justify-between"><span>Welcome bonus</span><span className="font-semibold text-lime">+100</span></li>
              </ul>
            </div>
            <Penguin pose="cheer" outfit={theme.outfit} className="absolute -bottom-20 left-1/2 size-28 -translate-x-1/2" />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="font-display text-3xl font-extrabold sm:text-4xl">What you get</h2>
          <ul className="mt-8 grid gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {PERKS.map(([icon, title, body]) => (
              <li key={title} className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
                <p className="text-3xl" aria-hidden="true">{icon}</p>
                <h3 className="mt-4 font-display text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm text-mist/70">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="font-display text-3xl font-extrabold sm:text-4xl">How it works</h2>
          <ol className="mt-8 grid list-none gap-4 p-0 lg:grid-cols-3">
            {STEPS.map(([title, body], i) => (
              <li key={title} className="flex gap-4 rounded-3xl border border-white/10 p-6">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lime font-display font-bold text-night">{i + 1}</span>
                <div>
                  <h3 className="font-display text-lg font-bold">{title}</h3>
                  <p className="mt-1 text-sm text-mist/70">{body}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-10 text-center">
            <a href="/club/" className="inline-block rounded-xl bg-lime px-8 py-4 font-semibold text-night transition-transform hover:-translate-y-0.5">
              Join Sync Club
            </a>
          </div>
        </section>
      </main>

      <SiteFooter
        socials={siteContent.socials}
        footer={siteContent.footer}
        logo={siteContent.hero.logo}
        theme={theme}
        mascotName={mascotName(siteContent)}
      />
    </div>
  )
}
