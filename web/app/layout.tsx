import type { Metadata } from "next";
import Link from "next/link";
import { Snowfall } from "@/components/snowfall";
import "./globals.css";
import "./effects.css";
export const metadata: Metadata = {
  title: "Material Store",
  description: "Учёт строительных материалов",
};
export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>
        <header>
          <div className="wrap flex items-center justify-between py-2 lg:py-2.5">
            <Link href="/" className="wordmark">
              <svg width="35" height="36" viewBox="0 0 36 36" aria-hidden="true">
                <path d="M11 13V9a7 7 0 0114 0v4" fill="none" stroke="currentColor" strokeWidth="3" />
                <path d="M4 10h28l2 24H2Z" fill="var(--color-brand)" />
                <path d="M10 28V15h4l4 6 4-6h4v13h-4v-7l-4 6-4-6v7Z" />
              </svg>
              <span>Material <span className="text-[#d99900]">Store</span></span>
            </Link>
            <Link href="/materials/new" className="flex items-center gap-2 text-sm font-bold">
              <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 3h18v18H3zM6 12h12m-6-6v12" />
              </svg>
              <span><span className="hidden sm:inline">Добавить </span>материал</span>
            </Link>
          </div>
        </header>
        <main>{children}</main>
        <footer className="wrap py-8 muted">
          Учебный склад · Приход, отпуск, перемещение и инвентаризация
        </footer>
        <Snowfall />
      </body>
    </html>
  );
}
