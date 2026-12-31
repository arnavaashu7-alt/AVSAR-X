"use client";

import { useState } from "react";
import Link from "next/link";
import { Calculator, ArrowRight, CheckCircle2 } from "lucide-react";
import { calculateCommissionBreakdown, formatInr } from "@/lib/commission";

export default function ForStartupsPage() {
  const [price, setPrice] = useState(2999);
  const [units, setUnits] = useState(150);
  const [rate, setRate] = useState(6.5);
  const breakdown = calculateCommissionBreakdown(price * units, rate);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 space-y-12">
      <div className="max-w-3xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">FOR INDIAN STARTUPS</p>
        <h1 className="mt-2 font-display font-bold fluid-h2">
          Prove Demand Before You Tool Up for Mass Manufacturing
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Submit your working prototype, validate real customer demand with zero equity dilution,
          and pay a transparent 5–8% commission only when your campaign succeeds.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-6 space-y-5">
          <div className="flex items-center gap-2 text-accent">
            <Calculator className="h-5 w-5" />
            <h2 className="font-display text-lg font-bold">Commission &amp; Payout Estimator</h2>
          </div>

          <div className="space-y-4 text-sm">
            <label className="block">
              <div className="flex justify-between mb-1">
                <span className="text-muted">Product Pre-Book Price (₹)</span>
                <span className="font-mono font-bold">{formatInr(price)}</span>
              </div>
              <input type="range" min={499} max={25000} step={100} value={price} onChange={(e) => setPrice(Number(e.target.value))} className="w-full accent-accent" />
            </label>

            <label className="block">
              <div className="flex justify-between mb-1">
                <span className="text-muted">Confirmed Units Sold</span>
                <span className="font-mono font-bold">{units}</span>
              </div>
              <input type="range" min={10} max={1000} step={10} value={units} onChange={(e) => setUnits(Number(e.target.value))} className="w-full accent-accent" />
            </label>

            <label className="block">
              <div className="flex justify-between mb-1">
                <span className="text-muted">Avsar-X Commission (Admin configurable 5–8%)</span>
                <span className="font-mono font-bold">{rate.toFixed(1)}%</span>
              </div>
              <input type="range" min={5} max={8} step={0.5} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full accent-accent" />
            </label>
          </div>

          <div className="rounded-xl border border-line bg-bg/70 p-4 space-y-2 text-xs font-mono">
            <div className="flex justify-between"><span className="text-muted">Gross Campaign Value</span><span>{formatInr(breakdown.grossCampaignValueInr)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Avsar-X Commission ({breakdown.commissionRatePct}%)</span><span className="text-accent-warm">- {formatInr(breakdown.avsarxCommissionInr)}</span></div>
            <div className="flex justify-between"><span className="text-muted">GST on Commission (18%)</span><span className="text-muted">- {formatInr(breakdown.gstOnCommissionInr)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Est. Payment Processing (2%)</span><span className="text-muted">- {formatInr(breakdown.paymentProcessingFeeInr)}</span></div>
            <div className="flex justify-between"><span className="text-muted">GST on Processing Fee (18%)</span><span className="text-muted">- {formatInr(breakdown.gstOnPaymentFeeInr)}</span></div>
            <div className="flex justify-between border-t border-line pt-2 text-sm font-bold text-cta">
              <span>Est. Net Payable to Startup</span>
              <span>{formatInr(breakdown.netPayableToStartupInr)}</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-6 space-y-5">
          <h2 className="font-display text-lg font-bold">Startup Onboarding Checklist</h2>
          <ul className="space-y-3 text-sm text-muted">
            {[
              "Identity verification via authorised/offline docs (zero biometrics collected).",
              "Business PAN, entity details, and GSTIN only where legally applicable.",
              "Bank account holder verification aligned with business ownership.",
              "Working prototype photos, demo video link, and manufacturing BOM notes.",
              "Clear cancellation, refund, and estimated delivery timelines locked at launch.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cta" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <Link href="/founder" className="cta-sweep-btn inline-flex items-center gap-2 rounded-full bg-cta px-6 py-3 text-sm font-bold text-cta-ink">
            Open Founder Console <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
