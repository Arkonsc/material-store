// Реальные запросы к /api/chat через тот же клиент Chat, что использует useChat.
import { Chat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

const prompt = process.argv[2] || "Найди материалы со словом Проверка";
const approval = process.argv[3];
const chat = new Chat({ transport: new DefaultChatTransport({ api: "http://127.0.0.1:3000/api/chat" }) });
await chat.sendMessage({ text: prompt });
const pending = chat.messages.flatMap((m) => m.parts).filter((p) => p.type === "dynamic-tool" && p.state === "approval-requested");
console.log("PENDING", JSON.stringify(pending));
if (approval === "approve" || approval === "deny") {
  for (const part of pending) await chat.addToolApprovalResponse({ id: part.approval.id, approved: approval === "approve" });
  if (pending.length) await chat.sendMessage();
}
const evidence = { prompt, approval, pending, messages: chat.messages, error: chat.error?.message };
await mkdir(path.join("..", "tmp", "checks"), { recursive: true });
await appendFile(path.join("..", "tmp", "checks", "chat.jsonl"), JSON.stringify(evidence) + "\n");
console.log(JSON.stringify(evidence, null, 2));
if (chat.error) process.exitCode = 1;
