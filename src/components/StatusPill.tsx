const COLOR_MAP: Record<string, string> = {
  LIVE: "border-cta/40 bg-cta/10 text-cta",
  SUCCESSFUL: "border-success/40 bg-success/10 text-success",
  CONFIRMED: "border-success/40 bg-success/10 text-success",
  APPROVED: "border-success/40 bg-success/10 text-success",
  VERIFIED: "border-success/40 bg-success/10 text-success",
  RECONCILED: "border-success/40 bg-success/10 text-success",
  COMPLETED: "border-success/40 bg-success/10 text-success",
  RESOLVED: "border-success/40 bg-success/10 text-success",
  ACTIVE: "border-success/40 bg-success/10 text-success",
  UNDER_VERIFICATION: "border-accent-warm/40 bg-accent-warm/10 text-accent-warm",
  UNDER_REVIEW: "border-accent-warm/40 bg-accent-warm/10 text-accent-warm",
  PENDING: "border-accent-warm/40 bg-accent-warm/10 text-accent-warm",
  PROCESSING: "border-accent-warm/40 bg-accent-warm/10 text-accent-warm",
  REFUND_PROCESSING: "border-accent-warm/40 bg-accent-warm/10 text-accent-warm",
  OPEN: "border-accent/40 bg-accent/10 text-accent",
  INVESTIGATING: "border-accent/40 bg-accent/10 text-accent",
  IN_PROGRESS: "border-accent/40 bg-accent/10 text-accent",
  MANUFACTURING: "border-accent/40 bg-accent/10 text-accent",
  SHIPPED: "border-accent/40 bg-accent/10 text-accent",
  DELIVERED: "border-cta/40 bg-cta/10 text-cta",
  REFUNDED: "border-muted/40 bg-surface-2 text-muted",
  DRAFT: "border-line bg-surface-2 text-muted",
  UPCOMING: "border-line bg-surface-2 text-muted",
  FAILED: "border-danger/40 bg-danger/10 text-danger",
  PAYMENT_FAILED: "border-danger/40 bg-danger/10 text-danger",
  REJECTED: "border-danger/40 bg-danger/10 text-danger",
  SUSPENDED: "border-danger/40 bg-danger/10 text-danger",
  CANCELLED: "border-danger/40 bg-danger/10 text-danger",
  UNSUCCESSFUL: "border-danger/40 bg-danger/10 text-danger",
  HIGH: "border-danger/40 bg-danger/10 text-danger",
  CRITICAL: "border-danger/50 bg-danger/20 text-danger",
  MEDIUM: "border-accent-warm/40 bg-accent-warm/10 text-accent-warm",
  LOW: "border-accent/30 bg-accent/10 text-accent",
};

export function StatusPill({ status }: { status: string }) {
  const cls = COLOR_MAP[status] ?? "border-line bg-surface-2 text-muted";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider whitespace-nowrap ${cls}`}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}
