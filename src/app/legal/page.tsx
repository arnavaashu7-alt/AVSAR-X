import { AlertTriangle } from "lucide-react";

const SECTIONS = [
  {
    id: "terms",
    title: "1. Terms and Conditions (Draft)",
    text: "Avsar-X operates strictly as an online product pre-booking and demand-validation marketplace connecting verified Indian startups with customers. It does not facilitate equity crowdfunding, securities offerings, or profit-sharing arrangements. All campaigns specify fixed pre-booking prices, booking targets, deadlines, and disclosed refund rules prior to launch.",
  },
  {
    id: "privacy",
    title: "2. Privacy Policy — DPDP Act 2023 Readiness (Draft)",
    text: "Avsar-X collects only data necessary for account security, pre-booking fulfillment, grievance handling, and legally permitted founder verification. Sensitive KYC references are encrypted at rest (AES-256-GCM) and uploaded documents are stored in private non-public storage. Biometrics and unauthorised Aadhaar authentication are strictly prohibited. Consent is recorded explicitly with timestamps.",
  },
  {
    id: "refund",
    title: "3. Refund Policy (Draft)",
    text: "Where a campaign fails to meet its minimum booking target by the deadline, refunds are initiated via the legally approved payment-partner flow. Avsar-X does not mark a refund as completed until confirmed by the payment provider.",
  },
  {
    id: "cancellation",
    title: "4. Cancellation Policy (Draft)",
    text: "Customers may request cancellation while a campaign remains open prior to terms lock/production trigger, subject to disclosed processing terms. Once manufacturing begins, cancellations are reviewed against the campaign's published policy and Consumer Protection (E-Commerce) Rules.",
  },
  {
    id: "agreements",
    title: "5. Founder & Customer Agreements (Draft)",
    text: "Founders warrant truthfulness of prototype specs, ownership rights, GST applicability declarations, and manufacturing timelines, and agree to pay the disclosed commission (5–8%) plus applicable taxes on successful campaigns. Customers acknowledge that pre-bookings validate pilot manufacturing runs and carry disclosed production lead times.",
  },
  {
    id: "listing",
    title: "6. Product Listing Policy (Draft)",
    text: "Prohibited items, misrepresented renders presented as working prototypes, counterfeit goods, and financial-return promises are disallowed. Avsar-X Superadmin/Admin reviewers retain the right to suspend or edit listings with documented audit reasons.",
  },
  {
    id: "grievance",
    title: "7. Grievance Redressal Policy (Draft)",
    text: "Customers and founders may submit formal complaints from their authenticated dashboard (generating a tracked ticket code such as TKT-AVX-XXXX). Placeholder Grievance Officer contact details must be replaced prior to public launch per Consumer Protection (E-Commerce) Rules and IT Rules.",
  },
  {
    id: "regulatory",
    title: "8. Regulatory & Payment-Partner Review Checklist",
    text: "Before moving out of SANDBOX mode, qualified Indian legal and CA counsel must sign off on: RBI Payment Aggregator / nodal or escrow fund-custody agreements, UIDAI compliance, DPDP consent notices, GST invoicing & TCS applicability, IT/CERT-In cybersecurity obligations, and contractual liability limits.",
  },
];

export default function LegalPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 space-y-6">
      <div className="rounded-2xl border border-accent-warm/40 bg-accent-warm/10 p-5 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 shrink-0 text-accent-warm mt-0.5" />
        <div className="text-xs leading-relaxed text-accent-warm">
          <strong>DRAFT NOTICE — NOT LEGAL ADVICE:</strong> Every policy below is a working draft
          requiring formal review and customization by qualified Indian legal counsel and chartered
          accountants before commercial launch. Avsar-X makes no claim of regulatory approval in
          this prototype build.
        </div>
      </div>

      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">LEGAL &amp; COMPLIANCE DRAFTS</p>
        <h1 className="mt-2 font-display font-bold fluid-h2">Policies &amp; Disclosures</h1>
      </div>

      <div className="space-y-4">
        {SECTIONS.map((s) => (
          <section key={s.id} id={s.id} className="rounded-2xl border border-line bg-surface p-6 scroll-mt-24">
            <h2 className="font-display text-lg font-bold text-ink">{s.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
