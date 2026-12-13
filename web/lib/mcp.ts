import "server-only";
import { createMCPClient } from "@ai-sdk/mcp";
import type { ToolResult } from "@/types";

export function connectionError(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (/401|403|unauthorized|forbidden/i.test(message))
    return "Ошибка доступа к MCP. Проверьте MCP_TOKEN на обоих серверах.";
  if (message.startsWith("Не задана")) return message;
  return "MCP-сервер недоступен. Запустите Python-сервер на порту 8000.";
}
export async function openMcp() {
  const url = process.env.MCP_URL;
  const token = process.env.MCP_TOKEN;
  if (!url) throw new Error("Не задана переменная MCP_URL.");
  if (!token) throw new Error("Не задана переменная MCP_TOKEN.");
  return createMCPClient({
    transport: {
      type: "http",
      url,
      headers: { Authorization: `Bearer ${token}` },
    },
  });
}
export async function withMcp<T>(
  work: (client: Awaited<ReturnType<typeof openMcp>>) => Promise<T>,
): Promise<T> {
  let client;
  try {
    client = await openMcp();
  } catch (error) {
    throw new Error(connectionError(error));
  }
  try {
    return await work(client);
  } finally {
    await client.close();
  }
}
export async function readResource<T>(uri: string): Promise<T> {
  return withMcp(async (client) => {
    const result = await client.readResource({ uri });
    const content = result.contents.find((part) => "text" in part);
    if (!content || !("text" in content))
      throw new Error("Ресурс не содержит данных.");
    return JSON.parse(content.text as string) as T;
  });
}
export function resultText(result: ToolResult): string {
  return (
    result.content
      ?.filter((part) => part.type === "text")
      .map((part) => part.text)
      .join("\n") || "Операция выполнена."
  );
}
export async function callTool(
  name: string,
  args: Record<string, unknown>,
): Promise<ToolResult> {
  return withMcp(
    async (client) =>
      client.callTool({ name, arguments: args }) as Promise<ToolResult>,
  );
}
export async function listPrompts() {
  return withMcp((client) => client.experimental_listPrompts());
}
export async function getPrompt(name: string, args: Record<string, string>) {
  return withMcp((client) =>
    client.experimental_getPrompt({ name, arguments: args }),
  );
}
