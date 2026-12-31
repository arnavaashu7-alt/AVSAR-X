"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { Locale, t as translate } from "@/lib/i18n";

export type SessionUserClient = {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: string;
  status: string;
  mfaEnabled: boolean;
  mfaVerified: boolean;
  locale: string;
  avatarColor: string;
};

type AppContextValue = {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string) => string;
  theme: "dark" | "light";
  toggleTheme: () => void;
  user: SessionUserClient | null;
  refreshUser: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({
  children,
  initialUser,
  initialLocale = "en",
}: {
  children: React.ReactNode;
  initialUser: SessionUserClient | null;
  initialLocale?: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [user, setUser] = useState<SessionUserClient | null>(initialUser);

  useEffect(() => {
    const savedTheme = localStorage.getItem("avsarx_theme");
    if (savedTheme === "light" || savedTheme === "dark") {
      setTheme(savedTheme);
      document.documentElement.setAttribute("data-theme", savedTheme);
    }
    const savedLocale = localStorage.getItem("avsarx_locale");
    if (savedLocale === "en" || savedLocale === "hi-en") {
      setLocaleState(savedLocale);
    }
  }, []);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    localStorage.setItem("avsarx_locale", next);
    document.cookie = `avsarx_locale=${next}; path=/; max-age=31536000; SameSite=Lax`;
  };

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("avsarx_theme", next);
    document.documentElement.setAttribute("data-theme", next);
  };

  const refreshUser = async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
      } else {
        setUser(null);
      }
    } catch {
      // ignore transient errors
    }
  };

  return (
    <AppContext.Provider
      value={{
        locale,
        setLocale,
        t: (key) => translate(locale, key),
        theme,
        toggleTheme,
        user,
        refreshUser,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
