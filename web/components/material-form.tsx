"use client";
import { useActionState } from "react";
import Link from "next/link";
import { saveMaterial } from "@/app/materials/actions";
import type { FormState } from "@/types";
export function MaterialForm({ units }: { units: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveMaterial,
    {},
  );
  return (
    <form action={action} className="card max-w-lg space-y-4">
      {state.error && (
        <p role="alert" className="error">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="success">
          {state.success} <Link href="/materials">К списку →</Link>
        </p>
      )}
      <label>
        Название
        <input name="name" required maxLength={120} placeholder="Цемент М500" />
      </label>
      <label>
        Единица измерения
        <select name="unit">
          {units.map((u) => (
            <option key={u}>{u}</option>
          ))}
        </select>
      </label>
      <label>
        Минимальный остаток на каждом складе
        <input
          name="minimum"
          type="number"
          min="0"
          max="1000000"
          step="0.001"
          defaultValue="10"
          required
        />
      </label>
      <button disabled={pending}>
        {pending ? "Сохранение…" : "Создать материал"}
      </button>
    </form>
  );
}
