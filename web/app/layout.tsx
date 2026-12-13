import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
export const metadata: Metadata = {
  title: "СтройСклад",
  description: "Учёт строительных материалов",
};
export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>
        <header className="border-b bg-white">
          <div className="max-w-5xl mx-auto px-4 py-5 flex flex-wrap gap-5 items-center justify-between">
            <Link href="/" className="text-xl font-bold">
              ▦ СтройСклад
            </Link>
            <nav className="flex flex-wrap gap-4 text-sm">
              <Link href="/materials">Материалы</Link>
              <Link href="/reference">Справочник</Link>
              <Link href="/chat">Ассистент</Link>
            </nav>
          </div>
        </header>
        <main className="max-w-5xl mx-auto p-4 sm:p-8">{children}</main>
        <footer className="max-w-5xl mx-auto px-4 py-8 muted">
          Учебный склад · Приход, отпуск, перемещение и инвентаризация
        </footer>
      </body>
    </html>
  );
}
