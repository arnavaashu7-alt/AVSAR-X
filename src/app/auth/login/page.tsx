"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck, KeyRound } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { isAdminRole } from "@/lib/constants";

export default function AuthPage() {
  const router = useRouter();
  const { refreshUser, t } = useApp();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"CUSTOMER" | "FOUNDER">("CUSTOMER");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, email, phone, password, role };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Authentication failed");
        return;
      }

      await refreshUser();
      const userRole = json.user?.role;
      if (isAdminRole(userRole)) router.push("/admin");
      else if (userRole === "FOUNDER") router.push("/founder");
      else router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const quickFill = (eMail: string, pw: string) => {
    setMode("login");
    setEmail(eMail);
    setPassword(pw);
    setError(null);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <div className="rounded-3xl border border-line bg-surface p-6 sm:p-8 shadow-xl">
          <div className="flex items-center gap-2 mb-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-accent/40 bg-accent/10 text-accent">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-display text-2xl font-bold">
                {mode === "login" ? t("auth.loginTitle") : t("auth.registerTitle")}
              </h1>
              <p className="text-xs text-muted">
                Protected by scrypt hashing, HTTP-only sessions &amp; RBAC
              </p>
            </div>
          </div>

          <div className="mb-6 grid grid-cols-2 rounded-xl border border-line bg-bg p-1">
            <button
              type="button"
              onClick={() => { setMode("login"); setError(null); }}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === "login" ? "bg-surface-2 text-accent" : "text-muted hover:text-ink"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode("register"); setError(null); }}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === "register" ? "bg-surface-2 text-accent" : "text-muted hover:text-ink"
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <label className="block text-xs">
                  <span className="text-muted">{t("auth.name")}</span>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </label>
                <label className="block text-xs">
                  <span className="text-muted">{t("auth.phone")}</span>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="mt-1 w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </label>
                <label className="block text-xs">
                  <span className="text-muted">{t("auth.accountType")}</span>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as "CUSTOMER" | "FOUNDER")}
                    className="mt-1 w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                  >
                    <option value="CUSTOMER">{t("auth.customer")}</option>
                    <option value="FOUNDER">{t("auth.founder")}</option>
                  </select>
                </label>
              </>
            )}

            <label className="block text-xs">
              <span className="text-muted">{t("auth.email")}</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="text-muted">{t("auth.password")}</span>
              <input
                type="password"
                required
                minLength={mode === "register" ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </label>

            {error && (
              <div className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-xs text-danger">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="cta-sweep-btn flex w-full items-center justify-center gap-2 rounded-full bg-cta py-3 text-sm font-bold text-cta-ink disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "login" ? t("auth.submitLogin") : t("auth.submitRegister")}
            </button>
          </form>
        </div>

        <aside className="rounded-3xl border border-accent-warm/30 bg-surface p-6 space-y-4">
          <div className="flex items-center gap-2 text-accent-warm">
            <KeyRound className="h-5 w-5" />
            <h2 className="font-display text-lg font-bold">Sandbox Test Accounts</h2>
          </div>
          <p className="text-xs leading-relaxed text-muted">
            Click any card below to pre-fill credentials for testing roles locally.{" "}
            <strong className="text-ink">Change all passwords before production deployment.</strong>
          </p>

          <div className="space-y-2.5">
            {[
              {
                role: "SUPERADMIN",
                desc: "Promote/demote admins & override-edit all posts",
                email: "arnavaashu7@gmail.com",
                pw: "AvsarX@Super2027!",
              },
              {
                role: "ADMIN",
                desc: "KYC review, fraud queue, disputes, commission",
                email: "admin@avsarx.demo",
                pw: "Admin@Avsar2027!",
              },
              {
                role: "FOUNDER",
                desc: "Submit KYC, list products, update milestones",
                email: "founder@avsarx.demo",
                pw: "Founder@2027!",
              },
              {
                role: "CUSTOMER",
                desc: "Pre-book sandbox campaigns, reviews & tickets",
                email: "customer@avsarx.demo",
                pw: "Customer@2027!",
              },
            ].map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => quickFill(acc.email, acc.pw)}
                className="w-full rounded-xl border border-line bg-bg/70 p-3.5 text-left hover:border-accent/45 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-accent">
                    {acc.role}
                  </span>
                  <span className="font-mono text-[10px] text-muted">Click to fill</span>
                </div>
                <p className="mt-1 font-mono text-xs text-ink break-all">{acc.email}</p>
                <p className="mt-0.5 text-[11px] text-muted">{acc.desc}</p>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
