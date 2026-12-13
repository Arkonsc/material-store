"use server";
import { revalidatePath } from "next/cache";
import { callTool, resultText } from "@/lib/mcp";
import { NEEDS_APPROVAL } from "@/lib/approval";
import type { FormState } from "@/types";

export async function saveMaterial(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  try {
    const result = await callTool("add_material", {
      name: String(form.get("name")),
      unit: String(form.get("unit")),
      minimum: Number(form.get("minimum")),
    });
    if (result.isError) return { error: resultText(result) };
    revalidatePath("/materials");
    return { success: "Материал создан. Откройте список материалов." };
  } catch (error) {
    return { error: (error as Error).message };
  }
}
export async function saveOperation(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const tool = String(form.get("tool"));
  if (!NEEDS_APPROVAL.includes(tool)) return { error: "Неизвестная операция." };
  if (form.get("confirmed") !== "yes")
    return { error: "Подтвердите операцию перед записью." };
  const materialId = Number(form.get("material_id"));
  const args: Record<string, unknown> = {
    material_id: materialId,
    warehouse_id: Number(form.get("warehouse_id")),
  };
  if (tool === "inventory_stock")
    args.actual_quantity = Number(form.get("quantity"));
  else args.quantity = Number(form.get("quantity"));
  if (tool === "transfer_stock")
    args.destination_id = Number(form.get("destination_id"));
  else
    args[tool === "issue_stock" ? "object_name" : "note"] = String(
      form.get("note"),
    );
  try {
    const result = await callTool(tool, args);
    if (result.isError) return { error: resultText(result) };
    revalidatePath("/materials");
    revalidatePath(`/materials/${materialId}`);
    return { success: "Операция записана. Остатки обновлены." };
  } catch (error) {
    return { error: (error as Error).message };
  }
}
