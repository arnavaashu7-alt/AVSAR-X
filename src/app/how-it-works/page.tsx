import Link from "next/link";
import { ShieldCheck, Target, Lock, Truck, ArrowRight } from "lucide-react";

export default function HowItWorksPage() {
  const steps = [
    {
      icon: ShieldCheck,
      step: "STAGE 01",
      title: "Founder & Prototype Verification",
      detail:
        "Founders complete a 4-stage submission covering compliant identity verification, business documentation (PAN/registration/optional GST if threshold applies), ownership proof, and working prototype inspection.",
    },
    {
      icon: Target,
      step: "STAGE 02",
      title: "Locked Campaign Terms & Demand Target",
      detail:
        "Once approved by an admin reviewer, the campaign launches with a predefined minimum booking target, price, deadline, and refund policy. Terms are locked at launch and visible on the public Trust Profile.",
    },
    {
      icon: Lock,
      step: "STAGE 03",
      title: "Protected Payment Flow (Partner-Ready)",
      detail:
        "Customers pre-book via UPI, Card, or NetBanking. Booking counts update strictly after signed server-side payment confirmation. Failed campaigns initiate partner-confirmed refunds.",
    },
    {
      icon: Truck,
      step: "STAGE 04",
      title: "7-Stage Manufacturing Accountability",
      detail:
        "Successful campaigns update backers across Preparation, Material Procurement, Production, Quality Inspection, Packaging, Shipping, and Delivery — with evidence notes and tracking numbers.",
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 space-y-10">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">HOW IT WORKS</p>
        <h1 className="mt-2 font-display font-bold fluid-h2">
          Transparent Pre-Booking, Built for Real Accountability
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
          Avsar-X replaces blind pre-orders and hype with verifiable demand validation. This is a
          physical product marketplace — never an equity or investment-return platform.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {steps.map((s) => (
          <div key={s.step} className="rounded-2xl border border-line bg-surface p-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-widest text-accent">{s.step}</span>
              <s.icon className="h-5 w-5 text-accent-warm" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-ink">{s.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{s.detail}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/explore" className="cta-sweep-btn inline-flex items-center gap-2 rounded-full bg-cta px-6 py-3 text-sm font-bold text-cta-ink">
          Explore Live Campaigns <ArrowRight className="h-4 w-4" />
        </Link>
        <Link href="/trust-safety" className="inline-flex items-center rounded-full border border-line bg-surface px-6 py-3 text-sm font-semibold text-ink hover:border-accent/40">
          View Trust &amp; Safety Model
        </Link>
      </div>
    </div>
  );
}
