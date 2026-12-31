"use client";

import Link from "next/link";
import { Clock, ArrowUpRight } from "lucide-react";
import { VerificationBadge } from "./VerificationBadge";
import { StatusPill } from "./StatusPill";
import { formatInr } from "@/lib/commission";
import { useApp } from "./AppProvider";

export interface MarketplaceItem {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  category: string;
  startupName: string;
  city: string;
  image: string;
  productStatus: string;
  isDemoData: boolean;
  estimatedDelivery: string;
  badges: string[];
  campaign: {
    id: string;
    priceInr: number;
    minBookingTarget: number;
    maxCapacity: number | null;
    confirmedBookings: number;
    progressPct: number;
    daysLeft: number;
    endDate: string;
    status: string;
    isFeatured: boolean;
  };
}

export function CampaignCard({ item }: { item: MarketplaceItem }) {
  const { t } = useApp();
  const c = item.campaign;

  return (
    <Link
      href={`/products/${item.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-all duration-300 ease-expo hover:-translate-y-1 hover:border-accent/45 hover:shadow-[0_18px_40px_-18px_var(--glow)]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-line bg-bg">
        <img
          src={item.image}
          alt={item.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 ease-expo group-hover:scale-[1.04]"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <StatusPill status={c.status} />
          {item.isDemoData && (
            <span className="rounded-full border border-accent-warm/40 bg-bg/85 px-2 py-0.5 font-mono text-[10px] text-accent-warm backdrop-blur">
              {t("card.demoBadge")}
            </span>
          )}
        </div>
        <span className="absolute bottom-3 left-3 rounded-md border border-line bg-bg/85 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink backdrop-blur">
          {item.category}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted truncate">
              {item.startupName} · {item.city}
            </p>
            <h3 className="mt-1 font-display text-lg font-bold tracking-tight text-ink group-hover:text-accent transition-colors">
              {item.title}
            </h3>
          </div>
          <span className="shrink-0 font-mono text-base font-bold text-ink">
            {formatInr(c.priceInr)}
          </span>
        </div>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{item.tagline}</p>

        {item.badges.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {item.badges.slice(0, 3).map((b) => (
              <VerificationBadge key={b} badgeType={b} compact />
            ))}
            {item.badges.length > 3 && (
              <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[10px] text-muted">
                +{item.badges.length - 3}
              </span>
            )}
          </div>
        )}

        <div className="mt-auto pt-5 space-y-2.5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-gradient-to-r from-accent to-cta transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(c.confirmedBookings > 0 ? 4 : 0, c.progressPct))}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
            <span className="text-ink">
              <strong className="text-cta">{c.confirmedBookings}</strong>/{c.minBookingTarget}{" "}
              <span className="text-muted">({c.progressPct}%)</span>
            </span>
            <span className="inline-flex items-center gap-1 text-muted">
              <Clock className="h-3 w-3 text-accent" />
              {c.daysLeft > 0 ? `${c.daysLeft} ${t("card.daysLeft")}` : t("card.ended")}
            </span>
          </div>

          <div className="flex items-center justify-between border-t border-line pt-3 text-xs font-medium text-accent">
            <span>{t("card.viewCampaign")}</span>
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        </div>
      </div>
    </Link>
  );
}
