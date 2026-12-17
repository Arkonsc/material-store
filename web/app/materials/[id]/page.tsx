import Link from "next/link";
import { readResource } from "@/lib/mcp";
import { OperationForm } from "@/components/operation-form";
import type { MaterialCard } from "@/types";
export const dynamic = "force-dynamic";
const kinds: Record<string, string> = {
  receipt: "Приход",
  issue: "Отпуск",
  transfer: "Перемещение",
  inventory: "Инвентаризация",
};
export default async function Card({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return <p className="error">Некорректный ID.</p>;
  let card: MaterialCard;
  try {
    card = await readResource(`warehouse://materials/${id}`);
  } catch (error) {
    return <p className="error">{(error as Error).message}</p>;
  }
  return (
    <div className="space-y-5">
      <Link href="/materials">← Все материалы</Link>
      <div>
        <h1>{card.name}</h1>
        <p className="muted">
          ID {card.id} · {card.unit} · Минимум на склад: {card.minimum}
        </p>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        {card.balances.map((b) => (
          <section key={b.id} className="card">
            <p className="muted">{b.name}</p>
            <p className="text-3xl font-bold my-2">
              {b.quantity}{" "}
              <span className="text-lg font-normal">{card.unit}</span>
            </p>
            <p>
              Дефицит:{" "}
              {Math.max(
                0,
                Math.round((card.minimum - b.quantity) * 1000) / 1000,
              )}{" "}
              {card.unit}
            </p>
          </section>
        ))}
      </div>
      <OperationForm
        materialId={card.id}
        warehouses={card.balances}
        unit={card.unit}
      />
      <section className="card overflow-x-auto">
        <h2>Журнал движений</h2>
        <p className="muted mb-3">Последние 30 записей · время UTC</p>
        {card.movements.length ? (
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th>Время</th>
                <th>Операция</th>
                <th>Склад</th>
                <th>Изменение</th>
                <th>Основание</th>
              </tr>
            </thead>
            <tbody>
              {card.movements.map((m) => (
                <tr key={m.id}>
                  <td data-label="Время">{m.created_at}</td>
                  <td data-label="Операция">{kinds[m.kind]}</td>
                  <td data-label="Склад">{m.warehouse_id}</td>
                  <td data-label="Изменение">
                    {m.delta > 0 ? "+" : ""}
                    {m.delta}
                  </td>
                  <td data-label="Основание">{m.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>Операций пока нет.</p>
        )}
      </section>
    </div>
  );
}
