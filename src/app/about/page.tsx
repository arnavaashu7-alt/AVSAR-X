import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 space-y-8">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">ABOUT AVSAR-X</p>
        <h1 className="mt-2 font-display font-bold fluid-h2">
          Where Indian Ideas Prove Genuine Demand
        </h1>
      </div>
      <div className="space-y-4 text-sm leading-relaxed text-muted">
        <p>
          Emerging Indian hardware and product founders face a hard catch-22: manufacturers demand
          high minimum order quantities, while customers hesitate to pre-book unknown brands with
          no proof of prototype quality or refund accountability.
        </p>
        <p>
          <strong className="text-ink">Avsar-X</strong> bridges that gap through multi-stage
          verification, locked campaign rules, milestone tracking, and payment-partner-ready refund
          architecture — earning a transparent 5–8% commission strictly on successful campaigns.
        </p>
        <p>
          Avsar-X is strictly a <strong className="text-ink">product pre-booking marketplace</strong>.
          We do not offer startup equity, securities, debentures, or financial returns.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href="/explore" className="rounded-full bg-cta px-6 py-2.5 text-sm font-bold text-cta-ink">
          Browse Verified Campaigns
        </Link>
        <Link href="/legal" className="rounded-full border border-line bg-surface px-6 py-2.5 text-sm font-semibold text-ink hover:border-accent/40">
          Review Legal Drafts
        </Link>
      </div>
    </div>
  );
}
