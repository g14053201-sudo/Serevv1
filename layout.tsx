import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Nav } from "@/components/Nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "ETS2 Сервер 24/7 — мониторинг, конвои, конфиг",
  description: "Панель круглосуточного выделенного сервера Euro Truck Simulator 2.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body className="min-h-screen text-slate-100 antialiased">
        <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0b0f17]/80 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-amber-500 text-lg">🚛</span>
              <span className="leading-tight">
                <span className="block text-sm font-bold tracking-wide">ETS2 SERVER</span>
                <span className="block text-[11px] text-amber-400">24/7 • Dedicated</span>
              </span>
            </Link>
            <Nav />
          </div>
          <div className="road opacity-40" />
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-10 pt-4 text-xs text-slate-500">
          Euro Truck Simulator 2 — торговая марка SCS Software. Панель не аффилирована с SCS.
        </footer>
      </body>
    </html>
  );
}
