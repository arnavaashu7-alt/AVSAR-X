import { ShieldCheck, Lock, Eye, AlertTriangle, ServerCrash } from "lucide-react";
import { BADGE_TYPES } from "@/lib/constants";

export default function TrustSafetyPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 space-y-12">
      <div className="max-w-3xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">TRUST &amp; SAFETY</p>
        <h1 className="mt-2 font-display font-bold fluid-h2">
          Security &amp; Verification Designed for Human Accountability
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          No badge on Avsar-X is issued automatically. Every approval, suspension, and fraud alert
          review requires an authenticated administrator recording a documented reason in our
          immutable audit log.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {BADGE_TYPES.map((b) => (
          <div key={b.key} className="rounded-2xl border border-line bg-surface p-5">
            <ShieldCheck className="h-5 w-5 text-accent" />
            <h2 className="mt-3 font-display text-base font-bold">{b.label}</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">{b.description}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {[
          {
            icon: Lock,
            title: "DPDP & UIDAI-Aware KYC",
            text: "Explicit consent required before KYC. Never collects biometrics, avoids raw Aadhaar storage, encrypts sensitive references with AES-256-GCM, and keeps uploaded documents in a private RBAC-gated vault.",
          },
          {
            icon: AlertTriangle,
            title: "Fraud Monitoring (No Auto-Ban)",
            text: "Detects high booking velocity, founder self-booking attempts, duplicate payment replays, and missing evidence. Signals route to human administrators instead of blindly accusing or banning users.",
          },
          {
            icon: ServerCrash,
            title: "Backend-First Integrity",
            text: "Frontend prices, verification flags, and booking counts are never trusted. Critical flows enforce Zod validation, rate limits, scrypt hashing, admin MFA, idempotency keys, and HMAC webhooks.",
          },
        ].map((card) => (
          <div key={card.title} className="rounded-2xl border border-accent/25 bg-surface p-6">
            <card.icon className="h-5 w-5 text-accent-warm" />
            <h3 className="mt-3 font-display text-base font-bold">{card.title}</h3>
            <p className="mt-2 text-xs leading-relaxed text-muted">{card.text}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-line bg-surface p-6">
        <div className="flex items-center gap-2 text-ink">
          <Eye className="h-5 w-5 text-accent" />
          <h2 className="font-display text-lg font-bold">Important Transparency Disclosure</h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Verification badges reflect documentation reviewed at the time of inspection — they do not
          constitute regulatory certification or an absolute guarantee of manufacturing delivery.
          Avsar-X provides dispute tickets, grievance redressal tracking, and audit transparency so
          issues remain visible and accountable.
        </p>
      </div>
    </div>
  );
}
