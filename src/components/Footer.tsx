import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface/60">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1 space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-accent/40 bg-accent/10 text-accent">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span className="font-display text-lg font-bold">
                AVSAR<span className="text-accent">-X</span>
              </span>
            </div>
            <p className="text-xs leading-relaxed text-muted">
              Discover and Pre-Book Verified Products. A product demand-validation marketplace for
              emerging Indian startups — not an equity, securities, or investment-return platform.
            </p>
            <p className="font-mono text-[10px] uppercase tracking-widest text-accent-warm">
              Sandbox Environment · No Real Money Charged
            </p>
          </div>

          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-widest text-muted mb-3">
              Marketplace
            </h3>
            <ul className="space-y-2 text-sm text-muted">
              <li><Link href="/explore" className="hover:text-ink transition-colors">Explore Campaigns</Link></li>
              <li><Link href="/how-it-works" className="hover:text-ink transition-colors">How It Works</Link></li>
              <li><Link href="/for-startups" className="hover:text-ink transition-colors">For Startups</Link></li>
              <li><Link href="/trust-safety" className="hover:text-ink transition-colors">Trust &amp; Safety</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-widest text-muted mb-3">
              Platform
            </h3>
            <ul className="space-y-2 text-sm text-muted">
              <li><Link href="/about" className="hover:text-ink transition-colors">About Us</Link></li>
              <li><Link href="/faq" className="hover:text-ink transition-colors">FAQ</Link></li>
              <li><Link href="/dashboard" className="hover:text-ink transition-colors">Customer Dashboard</Link></li>
              <li><Link href="/founder" className="hover:text-ink transition-colors">Founder Console</Link></li>
              <li><Link href="/admin" className="hover:text-ink transition-colors">Admin &amp; Review Console</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-widest text-muted mb-3">
              Legal Drafts (Review Required)
            </h3>
            <ul className="space-y-2 text-sm text-muted">
              <li><Link href="/legal#terms" className="hover:text-ink transition-colors">Terms &amp; Conditions</Link></li>
              <li><Link href="/legal#privacy" className="hover:text-ink transition-colors">Privacy Policy (DPDP Draft)</Link></li>
              <li><Link href="/legal#refund" className="hover:text-ink transition-colors">Refund &amp; Cancellation</Link></li>
              <li><Link href="/legal#grievance" className="hover:text-ink transition-colors">Grievance Redressal</Link></li>
              <li><Link href="/legal#agreements" className="hover:text-ink transition-colors">Founder &amp; Customer Agreements</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-line pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-muted">
          <p>© {new Date().getFullYear()} Avsar-X V2 (Prototype Build). All legal sections are drafts requiring review by qualified Indian legal counsel.</p>
          <p className="font-mono text-[11px]">Built for India · RBI / UIDAI / DPDP Aware Architecture</p>
        </div>
      </div>
    </footer>
  );
}
