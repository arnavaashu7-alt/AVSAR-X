import { ShieldCheck, Building2, Cpu, Factory, Award } from "lucide-react";
import { BADGE_TYPES } from "@/lib/constants";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  FOUNDER_VERIFIED: ShieldCheck,
  BUSINESS_VERIFIED: Building2,
  PROTOTYPE_INSPECTED: Cpu,
  MANUFACTURING_REVIEWED: Factory,
  DELIVERY_HISTORY: Award,
};

export function VerificationBadge({
  badgeType,
  compact = false,
}: {
  badgeType: string;
  compact?: boolean;
}) {
  const meta = BADGE_TYPES.find((b) => b.key === badgeType);
  const Icon = ICON_MAP[badgeType] ?? ShieldCheck;
  if (!meta) return null;

  return (
    <span
      title={meta.description}
      className={`inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/10 font-mono text-accent ${
        compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"
      }`}
    >
      <Icon className={compact ? "h-3 w-3 shrink-0" : "h-3.5 w-3.5 shrink-0"} />
      <span className="truncate">{compact ? meta.label.split(" ")[0] : meta.label}</span>
    </span>
  );
}
