"use server";
import { getPrompt } from "@/lib/mcp";
export async function promptText(
  name: string,
  warehouseId: string,
): Promise<{ text?: string; error?: string }> {
  try {
    const result = await getPrompt(name, { warehouse_id: warehouseId });
    return {
      text: result.messages
        .map((m) => (m.content.type === "text" ? m.content.text : ""))
        .join("\n"),
    };
  } catch {
    return {
      error: "Не удалось получить промпт. Проверьте сервер и ID склада.",
    };
  }
}
