import "server-only";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createOllama } from "ai-sdk-ollama";

export function chatModel() {
  if (process.env.LLM_PROVIDER === "openai-compatible") {
    if (!process.env.LLM_BASE_URL || !process.env.LLM_API_KEY)
      throw new Error("Не заданы LLM_BASE_URL или LLM_API_KEY.");
    return createOpenAICompatible({
      name: "llm",
      baseURL: process.env.LLM_BASE_URL,
      apiKey: process.env.LLM_API_KEY,
    }).chatModel(process.env.LLM_MODEL!);
  }
  return createOllama({
    baseURL: process.env.LLM_BASE_URL || "http://127.0.0.1:11434",
  })(process.env.LLM_MODEL || "qwen3:4b-instruct");
}
export async function modelStatus(): Promise<string> {
  try {
    if (process.env.LLM_PROVIDER === "openai-compatible")
      return process.env.LLM_API_KEY
        ? "Облачная модель настроена; доступ проверяется при запросе"
        : "Не задан ключ модели";
    const response = await fetch(
      `${process.env.LLM_BASE_URL || "http://127.0.0.1:11434"}/api/tags`,
      { signal: AbortSignal.timeout(3000), cache: "no-store" },
    );
    const data: { models: { name: string }[] } = await response.json();
    return data.models.some(
      (m) => m.name === (process.env.LLM_MODEL || "qwen3:4b-instruct"),
    )
      ? "Ollama доступна, модель установлена"
      : "Ollama доступна, но модель ещё не загружена";
  } catch {
    return "Модель недоступна. Панель склада продолжает работать.";
  }
}
