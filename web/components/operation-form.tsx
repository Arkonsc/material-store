"use client";
import { useActionState, useState } from "react";
import { saveOperation } from "@/app/materials/actions";
import { NEEDS_APPROVAL, OPERATION_LABELS } from "@/lib/approval";
import type { FormState, Warehouse } from "@/types";
export function OperationForm({
  materialId,
  warehouses,
  unit,
}: {
  materialId: number;
  warehouses: Warehouse[];
  unit: string;
}) {
  const [tool, setTool] = useState("receive_stock");
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveOperation,
    {},
  );
  return (
    <form
      action={action}
      onSubmit={(event) => {
        const confirmation = event.currentTarget.elements.namedItem("confirmed") as HTMLInputElement;
        confirmation.value = "no";
        const data = new FormData(event.currentTarget);
        if (
          NEEDS_APPROVAL.includes(tool) &&
          !window.confirm(
            `${OPERATION_LABELS[tool]}: ${data.get("quantity")} ${unit}. Склад ${data.get("warehouse_id")}${tool === "transfer_stock" ? ` → ${data.get("destination_id")}` : `; ${data.get("note")}`}\nЗаписать операцию в журнал?`,
          )
        ) {
          event.preventDefault();
        } else {
          confirmation.value = "yes";
        }
      }}
      className="card space-y-4"
    >
      <h2>Складская операция</h2>
      {state.error && (
        <p role="alert" className="error">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="success">
          {state.success}
        </p>
      )}
      <input type="hidden" name="material_id" value={materialId} />
      <input type="hidden" name="confirmed" defaultValue="no" />
      <label>
        Операция
        <select
          name="tool"
          value={tool}
          onChange={(e) => setTool(e.target.value)}
        >
          {NEEDS_APPROVAL.map((name) => (
            <option key={name} value={name}>
              {OPERATION_LABELS[name]}
            </option>
          ))}
        </select>
      </label>
      <div className="grid sm:grid-cols-2 gap-3">
        <label>
          Склад
          <select name="warehouse_id">
            {warehouses.map((w) => (
              <option value={w.id} key={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tool === "inventory_stock" ? "Фактический остаток" : "Количество"},{" "}
          {unit}
          <input
            name="quantity"
            type="number"
            min={tool === "inventory_stock" ? 0 : 0.001}
            max="1000000"
            step="0.001"
            required
          />
        </label>
      </div>
      {tool === "transfer_stock" ? (
        <label>
          Склад назначения
          <select name="destination_id" defaultValue="2">
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <label>
          {tool === "issue_stock" ? "Строительный объект" : "Основание"}
          <input name="note" required maxLength={200} />
        </label>
      )}
      <p className="muted">Перед записью появится окно подтверждения.</p>
      <button disabled={pending}>
        {pending ? "Запись…" : "Записать операцию"}
      </button>
    </form>
  );
}
