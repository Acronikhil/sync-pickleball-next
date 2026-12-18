import { business, policyLinks } from "@/lib/business";

export function PolicyPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="site-root grain min-h-svh px-4 py-16 sm:px-6">
      <article className="mx-auto max-w-3xl">
        <a href="/" className="text-sm font-semibold text-lime hover:underline">
          Back to Sync
        </a>
        <h1 className="mt-8 font-display text-4xl font-bold tracking-tight md:text-5xl">{title}</h1>
        <p className="mt-4 text-sm text-mist/50">Last updated {business.lastUpdated}</p>
        {intro && <p className="mt-8 text-lg text-mist/80">{intro}</p>}
        <div className="policy-body mt-10 space-y-8 text-mist/80">{children}</div>

        <nav aria-label="Policies" className="mt-16 border-t border-white/10 pt-8">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-mist/60">
            {policyLinks.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="hover:text-lime">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </article>
    </main>
  );
}

export function Section({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-xl font-bold text-cream">{heading}</h2>
      {children}
    </section>
  );
}

export function ContactLine() {
  return (
    <p>
      Call or WhatsApp us on <a href={`tel:${business.phone}`} className="text-lime">{business.phone}</a>, or
      write to <a href={`mailto:${business.email}`} className="text-lime">{business.email}</a>.
    </p>
  );
}
