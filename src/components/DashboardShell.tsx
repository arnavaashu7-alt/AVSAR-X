"use client";

import React from "react";
import Link from "next/link";
import { Shield } from "lucide-react";

export type ShellTab = {
  id: string;
  label: string;
  badge?: number;
  icon: React.ReactNode;
};

export function DashboardShell({
  title,
  subtitle,
  roleLabel,
  tabs,
  activeTab,
  onSelectTab,
  children,
}: {
  title: string;
  subtitle: string;
  roleLabel: string;
  tabs: ShellTab[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-accent">
            <Shield className="h-3 w-3" />
            {roleLabel}
          </span>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
        </div>
        <Link
          href="/explore"
          className="inline-flex items-center justify-center rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink hover:border-accent/40 transition-colors self-start sm:self-auto"
        >
          ← Back to Marketplace
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
          {tabs.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`flex items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium whitespace-nowrap transition-all duration-200 ${
                  active
                    ? "border-accent/40 bg-accent/10 text-accent"
                    : "border-line bg-surface text-muted hover:text-ink hover:border-accent/25"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  {tab.icon}
                  {tab.label}
                </span>
                {typeof tab.badge === "number" && tab.badge > 0 && (
                  <span className="rounded-full bg-accent-warm/20 px-1.5 py-0.5 font-mono text-[10px] text-accent-warm">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        <section className="min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-6">
          {children}
        </section>
      </div>
    </div>
  );
}
