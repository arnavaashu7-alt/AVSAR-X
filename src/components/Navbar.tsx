"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Menu,
  X,
  Sun,
  Moon,
  Languages,
  ShieldCheck,
  LayoutDashboard,
  LogOut,
  PlusCircle,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { isAdminRole } from "@/lib/constants";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, locale, setLocale, theme, toggleTheme, t, refreshUser } = useApp();
  const [open, setOpen] = useState(false);

  const navLinks = [
    { href: "/", label: t("nav.home") },
    { href: "/explore", label: t("nav.explore") },
    { href: "/how-it-works", label: t("nav.howItWorks") },
    { href: "/for-startups", label: t("nav.forStartups") },
    { href: "/trust-safety", label: t("nav.trust") },
    { href: "/about", label: t("nav.about") },
    { href: "/faq", label: t("nav.faq") },
  ];

  const dashboardHref = user
    ? isAdminRole(user.role)
      ? "/admin"
      : user.role === "FOUNDER"
      ? "/founder"
      : "/dashboard"
    : "/auth/login";

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshUser();
    setOpen(false);
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-30 w-full border-b border-line bg-bg/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-accent/40 bg-accent/10 text-accent shadow-[0_0_20px_var(--glow)] transition-transform duration-300 ease-expo group-hover:scale-105">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="flex flex-col leading-none">
            <span className="font-display text-lg font-bold tracking-tight text-ink">
              AVSAR<span className="text-accent">-X</span>
            </span>
            <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted">
              Verified V2
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
          {navLinks.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors duration-200 whitespace-nowrap ${
                  active
                    ? "bg-surface-2 text-accent"
                    : "text-muted hover:text-ink hover:bg-surface/80"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setLocale(locale === "en" ? "hi-en" : "en")}
            title="Switch English / Hinglish"
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-line bg-surface px-2 font-mono text-[11px] font-medium text-muted hover:text-ink hover:border-accent/40 transition-colors"
          >
            <Languages className="h-3.5 w-3.5 text-accent" />
            <span>{locale === "en" ? "EN" : "HING"}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:text-ink hover:border-accent/40 transition-colors"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            href="/founder"
            className="hidden xl:inline-flex h-9 items-center gap-1.5 rounded-lg border border-accent/35 bg-accent/10 px-3 text-xs font-semibold text-accent hover:bg-accent/20 transition-colors whitespace-nowrap"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            {t("nav.listProduct")}
          </Link>

          {user ? (
            <div className="hidden sm:flex items-center gap-1.5">
              <Link
                href={dashboardHref}
                className="cta-sweep-btn inline-flex h-9 items-center gap-1.5 rounded-full bg-cta px-3.5 text-xs font-bold text-cta-ink shadow-sm hover:opacity-95 transition-opacity whitespace-nowrap"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>
                  {user.role === "SUPERADMIN"
                    ? "Superadmin"
                    : user.role === "ADMIN"
                    ? "Admin"
                    : user.role === "FOUNDER"
                    ? "Founder"
                    : "Dashboard"}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title={t("nav.logout")}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:text-danger hover:border-danger/40 transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/auth/login"
              className="cta-sweep-btn hidden sm:inline-flex h-9 items-center rounded-full bg-cta px-4 text-xs font-bold text-cta-ink hover:opacity-95 transition-opacity whitespace-nowrap"
            >
              {t("nav.login")}
            </Link>
          )}

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-ink"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t border-line bg-surface px-4 pb-4 pt-3 space-y-1.5">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`block rounded-lg px-3 py-2 text-sm font-medium ${
                pathname === item.href
                  ? "bg-surface-2 text-accent"
                  : "text-muted hover:text-ink hover:bg-surface-2/60"
              }`}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/founder"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm font-medium text-accent hover:bg-surface-2/60"
          >
            {t("nav.listProduct")}
          </Link>
          <div className="pt-2 border-t border-line flex flex-col gap-2">
            {user ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setOpen(false)}
                  className="inline-flex justify-center rounded-full bg-cta px-4 py-2 text-sm font-bold text-cta-ink"
                >
                  {t("nav.dashboard")} ({user.role})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg border border-line px-4 py-2 text-sm text-danger"
                >
                  {t("nav.logout")}
                </button>
              </>
            ) : (
              <Link
                href="/auth/login"
                onClick={() => setOpen(false)}
                className="inline-flex justify-center rounded-full bg-cta px-4 py-2 text-sm font-bold text-cta-ink"
              >
                {t("nav.login")}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
