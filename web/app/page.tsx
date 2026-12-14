import Link from "next/link";
import { HeroTools } from "@/components/hero-tools";
import { readResource } from "@/lib/mcp";
import { modelStatus } from "@/lib/llm";
import type { Reference } from "@/types";
export const dynamic = "force-dynamic";
const sections = [
  ["/materials", "Материалы", "left top"],
  ["/materials/new", "Новый материал", "right top"],
  ["/reference", "Справочник", "left bottom"],
  ["/chat", "Ассистент", "right bottom"],
];
const services = [
  ["/materials", "Складской учёт", "Остатки и движение материалов", "M2 21V8l10-6 10 6v13H2ZM6 21V10h12v11M6 14h12M6 18h12"],
  ["/chat", "Ассистент", "Вопросы и операции на складе", "M3 16v-5a9 9 0 0118 0v6a4 4 0 01-4 4h-5M3 11h4v7H5a2 2 0 01-2-2ZM21 11h-4v7h4"],
  ["/reference", "Справочник", "Склады, единицы и правила", "M3 19V3h6q3 0 3 3 0-3 3-3h6v16h-6q-3 0-3 3 0-3-3-3ZM12 6v16"],
];
export default async function Home() {
  const [mcp, model] = await Promise.all([
    readResource<Reference>("warehouse://reference")
      .then(() => "MCP-сервер подключён")
      .catch((e: Error) => e.message),
    modelStatus(),
  ]);
  return (
    <div className="home">
      <div className="bg-ink text-white">
        <div className="wrap services">
          {services.map(([href, title, caption, icon]) => (
            <Link href={href} key={href}>
              <svg width="35" height="35" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.5" strokeLinejoin="round" className="text-brand" aria-hidden="true">
                <path d={icon} />
              </svg>
              <span><strong>{title}</strong><small>{caption}</small></span>
            </Link>
          ))}
        </div>
      </div>
      <section className="hero">
        <p className="uppercase font-bold tracking-widest">Всё на своих местах</p>
        <h1>Учёт материалов</h1>
        <p>Остатки на складах, движение материалов и план пополнения.</p>
        <Link className="cta bg-ink text-white" href="/materials">Открыть материалы</Link>
        <HeroTools />
      </section>
      <div className="wrap intro">
        <h2>С чего начать</h2>
        <p>
          Создайте материал, откройте его карточку и оформите приход. Панель
          работает без модели.
        </p>
        <Link className="cta bg-white" href="/chat">Перейти в чат →</Link>
      </div>
      <div className="wrap grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-6 mb-10">
        {sections.map(([href, label, backgroundPosition]) => (
          <Link className="section-link" href={href} key={href}>
            {label}
            <span style={{ backgroundPosition }} />
          </Link>
        ))}
      </div>
      <div className="wrap grid sm:grid-cols-2 gap-4">
        <div className="card">
          <h2>Склад</h2>
          <p>{mcp}</p>
        </div>
        <div className="card">
          <h2>Ассистент</h2>
          <p>{model}</p>
        </div>
      </div>
    </div>
  );
}
