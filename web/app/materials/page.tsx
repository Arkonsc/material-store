import Link from "next/link";
import { readResource } from "@/lib/mcp";
import type { Material } from "@/types";
export const dynamic = "force-dynamic";
export default async function Materials() {
  let items: Material[];
  try {
    items = await readResource("warehouse://materials");
  } catch (error) {
    return <p className="error">{(error as Error).message}</p>;
  }
  return (
    <div className="space-y-5">
      <div className="flex justify-between gap-4 flex-wrap items-center">
        <div>
          <h1>Материалы</h1>
          <p className="muted">
            Последние 100 позиций · остаток суммарно по двум складам
          </p>
        </div>
        <Link
          href="/materials/new"
          className="cta bg-brand"
        >
          + Добавить материал
        </Link>
      </div>
      <div className="card overflow-x-auto">
        {items.length ? (
          <table className="w-full">
            <thead>
              <tr>
                <th>Материал</th>
                <th>Всего</th>
                <th>Минимум / склад</th>
              </tr>
            </thead>
            <tbody>
              {items.map((m) => (
                <tr key={m.id}>
                  <td data-label="Материал">
                    <div>
                      <Link href={`/materials/${m.id}`} className="font-semibold">
                        {m.name}
                      </Link>
                      <div className="muted">ID {m.id}</div>
                    </div>
                  </td>
                  <td data-label="Всего">
                    {m.total} {m.unit}
                  </td>
                  <td data-label="Минимум / склад">
                    {m.minimum} {m.unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>Пока нет материалов. Добавьте первый.</p>
        )}
      </div>
    </div>
  );
}
