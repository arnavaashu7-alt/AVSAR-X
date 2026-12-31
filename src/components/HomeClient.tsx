"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  ShieldCheck,
  Building2,
  Cpu,
  Factory,
  Award,
  Lock,
  RefreshCcw,
  FileCheck2,
  ChevronDown,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { HeroCanvas } from "./HeroCanvas";
import { CampaignCard, type MarketplaceItem } from "./CampaignCard";
import { useApp } from "./AppProvider";
import { BADGE_TYPES } from "@/lib/constants";

const FAQ_ITEMS = [
  {
    q: "Is Avsar-X an equity or investment platform?",
    a: "No. Avsar-X is strictly a product pre-booking and demand-validation marketplace. Customers pre-book tangible products from emerging Indian startups — there is no equity, profit-sharing, or investment return.",
  },
  {
    q: "How are confirmed booking counts kept honest?",
    a: "Every booking count on Avsar-X is incremented atomically on the server inside a database transaction only after a signed payment-partner webhook confirms the payment. Failed payments and founder self-bookings never increment the counter.",
  },
  {
    q: "Does Avsar-X directly hold customer money in a bank balance?",
    a: "No. Payment collection, fund custody, and milestone-based fund release are architecturally separated around a legally reviewed arrangement with an authorised payment partner. In development/demo mode, all transactions run inside a clearly labelled SANDBOX simulation.",
  },
  {
    q: "What happens if a campaign misses its minimum booking target?",
    a: "If a campaign ends unsuccessfully below its minimum booking target, refunds are initiated via the agreed payment-partner flow. Avsar-X never marks a refund complete until provider confirmation is received.",
  },
  {
    q: "How does founder Aadhaar / identity verification work?",
    a: "Avsar-X never collects biometrics and never builds an unauthorised Aadhaar auth system. Founders may use compliant partner/offline verification (such as DigiLocker/Offline XML) or alternative officially accepted ID documents with explicit DPDP consent. Sensitive references are encrypted at rest.",
  },
  {
    q: "What commission does Avsar-X charge startups?",
    a: "Avsar-X charges a configurable commission between 5% and 8% (default 6.5%) only on successful campaigns, alongside disclosed payment-processing fees and applicable GST.",
  },
];

export function HomeClient({
  featured,
  stats,
}: {
  featured: MarketplaceItem[];
  stats: {
    activeCampaigns: number;
    verifiedFounders: number;
    confirmedUnits: number;
    commissionPct: string;
  };
}) {
  const { t } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const badgeIcons = [ShieldCheck, Building2, Cpu, Factory, Award];

  return (
    <div className="w-full">
      {/* 1. Editorial Fintech Hero */}
      <section className="relative overflow-hidden border-b border-line bg-bg">
        <HeroCanvas />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-accent/10 blur-[120px]"
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 sm:pb-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-accent/35 bg-surface/80 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-accent backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              {t("hero.eyebrow")}
            </span>

            <h1 className="mt-6 font-display font-bold text-ink fluid-hero">
              {t("hero.title")}
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              {t("hero.subtitle")}
            </p>

            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link
                href="/explore"
                className="cta-sweep-btn inline-flex items-center justify-center gap-2 rounded-full bg-cta px-6 py-3.5 text-sm font-bold text-cta-ink shadow-[0_0_28px_rgba(163,230,53,0.25)] transition-transform duration-200 hover:scale-[1.02]"
              >
                {t("hero.ctaPrimary")}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/founder"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-line bg-surface/80 px-6 py-3.5 text-sm font-semibold text-ink backdrop-blur hover:border-accent/50 hover:text-accent transition-colors"
              >
                {t("hero.ctaSecondary")}
              </Link>
            </div>

            <p className="mt-6 inline-flex items-start gap-2 rounded-xl border border-line bg-surface/70 px-3.5 py-2.5 text-xs text-muted backdrop-blur">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-warm" />
              <span>{t("hero.notice")}</span>
            </p>
          </div>

          {/* Real DB Metrics Strip */}
          <div className="mt-14 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {[
              { label: "Verified Campaigns", value: String(stats.activeCampaigns), sub: "Approved & tracked" },
              { label: "Verified Founders", value: String(stats.verifiedFounders), sub: "Human admin reviewed" },
              { label: "Confirmed Units", value: String(stats.confirmedUnits), sub: "Server-verified bookings" },
              { label: "Platform Commission", value: `${stats.commissionPct}%`, sub: "Success only (5–8%)" },
            ].map((m) => (
              <div
                key={m.label}
                className="glass-panel rounded-2xl p-4 sm:p-5 transition-colors hover:border-accent/35"
              >
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                  {m.label}
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-ink sm:text-3xl">
                  {m.value}
                </p>
                <p className="mt-1 text-xs text-muted">{m.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Featured Verified Campaigns */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
              01 // LIVE MARKETPLACE
            </p>
            <h2 className="mt-2 font-display font-bold fluid-h2">{t("sections.featured")}</h2>
            <p className="mt-1.5 text-sm text-muted">{t("sections.featuredSub")}</p>
          </div>
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
          >
            View all campaigns <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((item) => (
            <CampaignCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      {/* 3. How It Works */}
      <section className="border-y border-line bg-surface/40">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent-warm">
            02 // DEMAND VALIDATION FLOW
          </p>
          <h2 className="mt-2 font-display font-bold fluid-h2">{t("sections.howTitle")}</h2>
          <p className="mt-1.5 text-sm text-muted">{t("sections.howSub")}</p>

          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                num: "01",
                title: "Multi-Stage Verification",
                desc: "Founders submit consent-backed identity, business, ownership, and prototype evidence. Admins review manually before badges are issued.",
              },
              {
                num: "02",
                title: "Demand Validation Window",
                desc: "Campaigns launch with locked booking targets, deadlines, and refund terms. Only webhook-verified transactions count.",
              },
              {
                num: "03",
                title: "Protected Payment Split",
                desc: "Collection, custody, and release are structured for legally reviewed payment-partner arrangements. Unsuccessful campaigns trigger refunds.",
              },
              {
                num: "04",
                title: "Milestone Accountability",
                desc: "Successful campaigns progress through 7 tracked stages — from material procurement and QA to shipping and delivery updates.",
              },
            ].map((step) => (
              <div
                key={step.num}
                className="rounded-2xl border border-line bg-surface p-6 transition-colors hover:border-accent/40"
              >
                <span className="font-mono text-2xl font-bold text-accent/80">{step.num}</span>
                <h3 className="mt-4 font-display text-lg font-bold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Founder Verification & 5 Separate Badges */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.35fr] lg:items-center">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
              03 // TRUST FRAMEWORK
            </p>
            <h2 className="mt-2 font-display font-bold fluid-h2">{t("sections.trustTitle")}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Avsar-X deliberately refuses to invent arbitrary numerical &ldquo;trust scores&rdquo;
              or promise risk-free delivery. Instead, every startup gets a transparent{" "}
              <strong className="text-ink">Trust Profile</strong> displaying exact verification
              states, reviewed dates, prior deliveries, and reported issues.
            </p>
            <Link
              href="/trust-safety"
              className="mt-6 inline-flex items-center gap-2 rounded-lg border border-accent/40 bg-accent/10 px-4 py-2.5 text-sm font-semibold text-accent hover:bg-accent/20 transition-colors"
            >
              Read Full Verification Framework <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {BADGE_TYPES.map((b, i) => {
              const Icon = badgeIcons[i] ?? ShieldCheck;
              return (
                <div
                  key={b.key}
                  className={`rounded-2xl border border-line bg-surface p-5 ${
                    i === 4 ? "sm:col-span-2" : ""
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-accent/35 bg-accent/10 text-accent">
                      <Icon className="h-4 w-4" />
                    </span>
                    <h3 className="font-display text-sm font-bold text-ink">{b.label}</h3>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted">{b.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Escrow & Payment Protection Architecture */}
      <section className="border-y border-line bg-surface/40">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cta">
            04 // PAYMENT PROTECTION
          </p>
          <h2 className="mt-2 font-display font-bold fluid-h2">{t("sections.escrowTitle")}</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">{t("sections.escrowSub")}</p>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              {
                icon: Lock,
                title: "1. Collection Separation",
                desc: "Payments via UPI, Cards, or NetBanking are validated through idempotent server orders and HMAC-signed webhooks. Standard PG balances are never misrepresented as escrow.",
              },
              {
                icon: FileCheck2,
                title: "2. Legal Custody Readiness",
                desc: "Designed for integration with an RBI-authorised payment partner / nodal or escrow arrangement after legal review — Avsar-X does not independently hold customer funds.",
              },
              {
                icon: RefreshCcw,
                title: "3. Verifiable Refunds",
                desc: "If a campaign fails or is eligible for cancellation, refund requests track explicit states (INITIATED → PROCESSING → COMPLETED) strictly upon provider confirmation.",
              },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-line bg-surface p-6">
                <item.icon className="h-6 w-6 text-accent" />
                <h3 className="mt-4 font-display text-base font-bold text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Startup Onboarding */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="rounded-3xl border border-accent/30 bg-gradient-to-br from-surface via-surface to-accent/10 p-8 sm:p-12">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
                05 // FOR INDIAN STARTUPS
              </p>
              <h2 className="mt-2 font-display font-bold fluid-h2">{t("sections.startupsTitle")}</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">{t("sections.startupsSub")}</p>
              <ul className="mt-5 space-y-2 text-sm text-ink">
                {[
                  "Non-GST startups below legal threshold supported cleanly",
                  "Transparent server-side commission & GST calculator",
                  "Private encrypted document vault for KYC & BOM proofs",
                  "Direct manufacturing milestone broadcasting to backers",
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cta" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
              <Link
                href="/for-startups"
                className="inline-flex items-center justify-center rounded-full border border-line bg-surface px-6 py-3 text-sm font-semibold text-ink hover:border-accent/50 transition-colors"
              >
                Explore Commission Model
              </Link>
              <Link
                href="/founder"
                className="cta-sweep-btn inline-flex items-center justify-center gap-2 rounded-full bg-cta px-6 py-3 text-sm font-bold text-cta-ink"
              >
                Start Founder Verification <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Clearly Labelled Placeholder Testimonials (No fake claims!) */}
      <section className="border-y border-line bg-surface/30">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-8">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
                06 // EARLY COMMUNITY FEEDBACK
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold">Testimonials</h2>
            </div>
            <span className="rounded-full border border-accent-warm/40 bg-accent-warm/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-accent-warm">
              Placeholder Slots — Genuine Customer Stories Only at Launch
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              "Slot 01 — Reserved for a verified customer testimonial after the first live fulfilled campaign.",
              "Slot 02 — Reserved for an Indian hardware founder sharing validated demand metrics post-pilot.",
              "Slot 03 — Reserved for a repeat pre-booking customer referencing milestone transparency.",
            ].map((slot, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-dashed border-line bg-bg/60 p-6 text-sm italic text-muted"
              >
                &ldquo;{slot}&rdquo;
                <p className="mt-4 font-mono text-[10px] not-italic uppercase tracking-widest text-muted/70">
                  Awaiting Post-Launch Verified Entry
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent text-center">
          07 // QUESTIONS
        </p>
        <h2 className="mt-2 font-display font-bold fluid-h2 text-center">
          {t("sections.faqTitle")}
        </h2>
        <div className="mt-10 space-y-3">
          {FAQ_ITEMS.map((item, i) => {
            const expanded = openFaq === i;
            return (
              <div
                key={item.q}
                className="rounded-2xl border border-line bg-surface overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(expanded ? null : i)}
                  aria-expanded={expanded}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-ink hover:text-accent transition-colors"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-muted transition-transform duration-200 ${
                      expanded ? "rotate-180 text-accent" : ""
                    }`}
                  />
                </button>
                {expanded && (
                  <div className="border-t border-line px-5 py-4 text-sm leading-relaxed text-muted">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
