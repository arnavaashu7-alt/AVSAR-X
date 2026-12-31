import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { getSessionUser } from "@/lib/auth";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SandboxBanner } from "@/components/SandboxBanner";
import type { Locale } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Avsar-X — Discover and Pre-Book Verified Products",
  description:
    "India's verified startup marketplace and protected pre-booking platform. Where ideas prove demand through transparent multi-stage verification.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get("avsarx_locale")?.value;
  const initialLocale: Locale = cookieLocale === "hi-en" ? "hi-en" : "en";

  const safeUser = user
    ? {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role,
        status: user.status,
        mfaEnabled: user.mfaEnabled,
        mfaVerified: user.mfaVerified,
        locale: user.locale,
        avatarColor: user.avatarColor,
      }
    : null;

  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased noise-overlay min-h-screen flex flex-col bg-bg text-ink">
        <AppProvider initialUser={safeUser} initialLocale={initialLocale}>
          <SandboxBanner />
          <Navbar />
          <main className="flex-1 w-full">{children}</main>
          <Footer />
        </AppProvider>
      </body>
    </html>
  );
}
