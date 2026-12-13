import { readResource } from "@/lib/mcp";
import type { Reference } from "@/types";
export const dynamic = "force-dynamic";
export default async function ReferencePage() {
  let data: Reference;
  try {
    data = await readResource("warehouse://reference");
  } catch (error) {
    return <p className="error">{(error as Error).message}</p>;
  }
  return (
    <div className="space-y-5">
      <h1>Справочник</h1>
      <div className="grid sm:grid-cols-2 gap-4">
        <section className="card">
          <h2>Склады</h2>
          {data.warehouses.map((w) => (
            <p key={w.id}>
              ID {w.id} · {w.name}
            </p>
          ))}
        </section>
        <section className="card">
          <h2>Единицы измерения</h2>
          <p>{data.units.join(" · ")}</p>
        </section>
      </div>
      <section className="card">
        <h2>Правила</h2>
        <p>{data.rules}</p>
        <p>Дефицит = max(0, минимум − остаток).</p>
        <p>Поставка = max(0, минимум + потребность объекта − остаток).</p>
        <p>Курс валют для импортной поставки можно запросить в чате.</p>
      </section>
    </div>
  );
}
