import Link from "next/link";
import { readResource } from "@/lib/mcp";
import { modelStatus } from "@/lib/llm";
import type { Reference } from "@/types";
export const dynamic = "force-dynamic";
export default async function Home() {
  const [mcp, model] = await Promise.all([
    readResource<Reference>("warehouse://reference")
      .then(() => "MCP-сервер подключён")
      .catch((e: Error) => e.message),
    modelStatus(),
  ]);
  return (
    <div className="space-y-6">
      <div>
        <p className="muted mb-2">УЧЁТ МАТЕРИАЛОВ</p>
        <h1>Всё на своих местах</h1>
        <p>Остатки на складах, движение материалов и план пополнения.</p>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="card">
          <h2>Склад</h2>
          <p>{mcp}</p>
        </div>
        <div className="card">
          <h2>Ассистент</h2>
          <p>{model}</p>
        </div>
      </div>
      <div className="card space-y-3">
        <h2>С чего начать</h2>
        <p>
          Создайте материал, откройте его карточку и оформите приход. Панель
          работает без модели.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link href="/materials">Открыть материалы →</Link>
          <Link href="/chat">Перейти в чат →</Link>
        </div>
      </div>
    </div>
  );
}
