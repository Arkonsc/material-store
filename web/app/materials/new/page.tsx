import { readResource } from "@/lib/mcp";
import { MaterialForm } from "@/components/material-form";
import type { Reference } from "@/types";
export const dynamic = "force-dynamic";
export default async function NewMaterial() {
  let data: Reference;
  try {
    data = await readResource<Reference>("warehouse://reference");
  } catch (error) {
    return <p className="error">{(error as Error).message}</p>;
  }
  return (
    <>
      <h1>Новый материал</h1>
      <p className="mb-5 muted">
        Начальный остаток — ноль. Поступление оформляется отдельно.
      </p>
      <MaterialForm units={data.units} />
    </>
  );
}
