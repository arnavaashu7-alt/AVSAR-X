export default function FaqPage() {
  const items = [
    ["Is Avsar-X a crowdfunding investment platform?", "No. Customers pre-book physical products only — zero equity, profit-sharing, or return promises."],
    ["Are demo listings real products right now?", "No. Seeded catalog entries are clearly tagged DEMO DATA for sandbox testing and evaluation."],
    ["Is GST mandatory for founders?", "No. Founders below the legal GST registration threshold can indicate 'GST not applicable' and still submit business verification."],
    ["Can anyone self-assign verification badges?", "No. Badges can only be issued or revoked by authorized administrators with a documented reason stored in AdminAction and AuditLog."],
    ["How does Superadmin access work?", "The configured Superadmin account (arnavaashu7@gmail.com) holds privileges to promote/demote ADMIN accounts and override-edit any product or campaign listing with full audit transparency."],
    ["Are Aadhaar numbers or biometrics stored?", "Never. Avsar-X avoids biometrics and raw Aadhaar number storage, using compliant partner/offline verification paths or alternative accepted documents with explicit consent."],
    ["Can a founder review or pre-book their own product?", "No. Self-booking is blocked server-side and logged to the Fraud Alert queue for human review."],
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 space-y-6">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">FAQ</p>
      <h1 className="font-display font-bold fluid-h2">Frequently Asked Questions</h1>
      <div className="space-y-3 pt-2">
        {items.map(([q, a]) => (
          <div key={q} className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="text-sm font-bold text-ink">{q}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
