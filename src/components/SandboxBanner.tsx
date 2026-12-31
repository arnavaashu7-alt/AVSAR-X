"use client";

import { AlertTriangle } from "lucide-react";
import { useApp } from "./AppProvider";

export function SandboxBanner() {
  const { t } = useApp();
  const isSandbox = (process.env.NEXT_PUBLIC_APP_MODE ?? "sandbox") !== "production";
  if (!isSandbox) return null;

  return (
    <div className="w-full border-b border-accent-warm/30 bg-accent-warm/10 px-4 py-1.5 text-center font-mono text-[11px] tracking-wide text-accent-warm">
      <span className="inline-flex items-center gap-1.5">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        <span>{t("sandbox.banner")}</span>
      </span>
    </div>
  );
}
