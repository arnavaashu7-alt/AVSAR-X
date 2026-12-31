"use client";

import { useEffect, useState } from "react";
import { Search, SlidersHorizontal, Loader2 } from "lucide-react";
import { CATEGORIES } from "@/lib/constants";
import { CampaignCard, type MarketplaceItem } from "@/components/CampaignCard";
import { useApp } from "@/components/AppProvider";

export default function ExplorePage() {
  const { t } = useApp();
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>("All");
  const [sort, setSort] = useState<string>("popular");
  const [q, setQ] = useState("");
  const [includePending, setIncludePending] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({
      category,
      sort,
      q,
      includePending: String(includePending),
    });
    fetch(`/api/products?${params.toString()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (active) setItems(data.items ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, sort, q, includePending]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
          CAMPAIGN CATALOG // INDIA
        </p>
        <h1 className="mt-2 font-display font-bold fluid-h2">{t("market.title")}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">{t("market.subtitle")}</p>
      </div>

      {/* Controls */}
      <div className="mb-6 rounded-2xl border border-line bg-surface p-4 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("market.searchPlaceholder")}
              className="w-full rounded-xl border border-line bg-bg py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-muted shrink-0" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort campaigns"
              className="rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            >
              <option value="popular">{t("market.sort.popular")}</option>
              <option value="ending">{t("market.sort.ending")}</option>
              <option value="priceLow">{t("market.sort.priceLow")}</option>
              <option value="progress">{t("market.sort.progress")}</option>
              <option value="recent">{t("market.sort.recent")}</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {["All", ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  category === cat
                    ? "border-accent bg-accent/15 text-accent"
                    : "border-line bg-bg text-muted hover:text-ink hover:border-accent/35"
                }`}
              >
                {cat === "All" ? t("market.allCategories") : cat}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-muted cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includePending}
              onChange={(e) => setIncludePending(e.target.checked)}
              className="rounded border-line accent-accent"
            />
            Show Under-Verification Queue
          </label>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-sm text-muted gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-accent" />
          Loading campaigns...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-surface/50 py-16 text-center text-sm text-muted">
          {t("market.noResults")}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <CampaignCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
