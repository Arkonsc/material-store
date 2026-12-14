// Реальные запросы к /api/chat через тот же клиент Chat, что использует useChat.
import { Chat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { createMCPClient } from "@ai-sdk/mcp";
import { loadEnvFile } from "node:process";
loadEnvFile(".env.local");
async function snapshot() {
  try {
    const client = await createMCPClient({
      transport: {
        type: "http",
        url: process.env.MCP_URL,
        headers: { Authorization: `Bearer ${process.env.MCP_TOKEN}` },
      },
    });
    try {
      return await client.readResource({ uri: `warehouse://materials/${process.env.TEST_MATERIAL_ID || "2"}` });
    } finally {
      await client.close();
    }
  } catch {
    return "MCP unavailable";
  }
}

const prompt = process.argv[2] || "Найди материалы со словом Проверка";
const approval = process.argv[3];
const chat = new Chat({
  transport: new DefaultChatTransport({
    api: "http://127.0.0.1:3000/api/chat",
  }),
});
const before = await snapshot();
await chat.sendMessage({ text: prompt });
const pending = chat.messages
  .flatMap((m) => m.parts)
  .filter((p) => p.type === "dynamic-tool" && p.state === "approval-requested");
const beforeDecision = await snapshot();
if (approval === "approve" || approval === "deny") {
  for (const part of pending) {
    const testId = Number(process.env.TEST_MATERIAL_ID);
    const isTestMaterial = testId > 0 && part.input?.material_id === testId;
    await chat.addToolApprovalResponse({
      id: part.approval.id,
      approved: approval === "approve" && isTestMaterial,
    });
  }
  if (pending.length) await chat.sendMessage();
}
const evidence = {
  prompt,
  approval,
  pending,
  before,
  beforeDecision,
  after: await snapshot(),
  messages: chat.messages,
  error: chat.error?.message,
};
await mkdir(path.join("..", "tmp", "checks"), { recursive: true });
await appendFile(
  path.join("..", "tmp", "checks", "chat.jsonl"),
  JSON.stringify(evidence) + "\n",
);
console.log(
  JSON.stringify({
    prompt,
    tools: chat.messages
      .flatMap((m) => m.parts)
      .filter((p) => p.type === "dynamic-tool")
      .map((p) => ({
        name: p.toolName,
        state: p.state,
        error: p.output?.isError,
      })),
    error: chat.error?.message,
  }),
);
if (chat.error) process.exitCode = 1;
