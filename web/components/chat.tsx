"use client";
import { useState } from "react";
import { useChat } from "@ai-sdk/react";
import { lastAssistantMessageIsCompleteWithApprovalResponses } from "ai";
import { promptText } from "@/app/chat/actions";
import type { ToolResult } from "@/types";

function outputText(output: unknown): string {
  if (typeof output === "object" && output !== null && "content" in output) {
    return (
      (output as ToolResult).content?.map((p) => p.text || "").join("\n") ||
      JSON.stringify(output, null, 2)
    );
  }
  return typeof output === "string" ? output : JSON.stringify(output, null, 2);
}
function isRefusal(output: unknown): boolean {
  return (
    typeof output === "object" &&
    output !== null &&
    "isError" in output &&
    output.isError === true
  );
}

export function Chat({
  prompts,
}: {
  prompts: { name: string; description: string }[];
}) {
  const [input, setInput] = useState("");
  const [warehouseId, setWarehouseId] = useState("1");
  const [promptError, setPromptError] = useState("");
  const [loadingPrompt, setLoadingPrompt] = useState(false);
  const {
    messages,
    sendMessage,
    status,
    error,
    addToolApprovalResponse,
    setMessages,
    clearError,
  } = useChat({
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });
  const waitingApproval = messages.some((m) =>
    m.parts.some(
      (p) => p.type === "dynamic-tool" && p.state === "approval-requested",
    ),
  );
  const busy =
    status === "submitted" || status === "streaming" || loadingPrompt;
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          disabled={busy}
          onClick={() => {
            setMessages([]);
            clearError();
            setPromptError("");
          }}
        >
          Новый разговор
        </button>
      </div>
      <div className="space-y-4" aria-live="polite">
        {!messages.length && (
          <div className="card">
            <p className="font-bold">Чем помочь?</p>
            <p className="muted mt-2">
              «Найди цемент» · «Рассчитай дефицит на складе 1» · «Какой курс USD
              к рублю?»
            </p>
          </div>
        )}
        {messages.map((message) => (
          <article
            key={message.id}
            className={`card ${message.role === "user" ? "bg-amber-50" : ""}`}
          >
            <p className="muted mb-2">
              {message.role === "user" ? "Вы" : "Ассистент"}
            </p>
            {message.parts.map((part, index) => {
              if (part.type === "text")
                return (
                  <p key={index} className="whitespace-pre-wrap break-words">
                    {part.text}
                  </p>
                );
              if (part.type !== "dynamic-tool") return null;
              return (
                <div
                  key={index}
                  className="my-3 border border-neutral-300 p-3 space-y-2"
                >
                  <p className="font-semibold break-all">
                    Инструмент: {part.toolName}
                  </p>
                  <pre className="text-xs whitespace-pre-wrap break-all">
                    {JSON.stringify(part.input, null, 2)}
                  </pre>
                  {part.state === "approval-requested" && (
                    <div>
                      <p className="mb-2">
                        Операция ожидает вашего решения. Данные ещё не изменены.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() =>
                            addToolApprovalResponse({
                              id: part.approval.id,
                              approved: true,
                            })
                          }
                        >
                          Выполнить
                        </button>
                        <button
                          className="bg-ink text-white hover:bg-neutral-700"
                          onClick={() =>
                            addToolApprovalResponse({
                              id: part.approval.id,
                              approved: false,
                            })
                          }
                        >
                          Отменить
                        </button>
                      </div>
                    </div>
                  )}
                  {part.state === "output-denied" && (
                    <p className="error">
                      Вы отказались. Операция не выполнена.
                    </p>
                  )}
                  {part.state === "output-available" && (
                    <div
                      className={isRefusal(part.output) ? "error" : "success"}
                    >
                      <p className="font-semibold">
                        {isRefusal(part.output)
                          ? "Отказ инструмента"
                          : "Результат инструмента"}
                      </p>
                      <pre className="text-xs whitespace-pre-wrap break-all mt-2">
                        {outputText(part.output)}
                      </pre>
                    </div>
                  )}
                  {part.state === "output-error" && (
                    <p className="error">{part.errorText}</p>
                  )}
                  {(part.state === "input-streaming" ||
                    part.state === "input-available") && (
                    <p className="muted">Подготовка вызова…</p>
                  )}
                </div>
              );
            })}
          </article>
        ))}
      </div>
      {busy && (
        <p role="status" className="muted">
          Ассистент работает… Первый ответ может занять больше времени.
        </p>
      )}
      {error && (
        <p role="alert" className="error">
          {error.message}
        </p>
      )}
      {promptError && <p className="error">{promptError}</p>}
      <section className="card space-y-3">
        <div className="flex flex-wrap gap-3 items-end">
          <label className="max-w-40">
            Склад для заготовки
            <select
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
            >
              <option value="1">Основной</option>
              <option value="2">Резервный</option>
            </select>
          </label>
          {prompts.map((p) => (
            <button
              key={p.name}
              className="bg-ink text-white hover:bg-neutral-700"
              disabled={busy || waitingApproval}
              title={p.description}
              onClick={async () => {
                setLoadingPrompt(true);
                setPromptError("");
                const result = await promptText(p.name, warehouseId);
                if (result.text) void sendMessage({ text: result.text });
                else setPromptError(result.error || "Ошибка промпта");
                setLoadingPrompt(false);
              }}
            >
              Проверить дефицит
            </button>
          ))}
        </div>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!input.trim() || busy || waitingApproval) return;
            void sendMessage({ text: input });
            setInput("");
          }}
        >
          <label>
            Ваш запрос
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              disabled={busy || waitingApproval}
              maxLength={2000}
              rows={3}
              placeholder="Напишите, что нужно сделать…"
            />
          </label>
          <button disabled={busy || waitingApproval || !input.trim()}>
            Отправить
          </button>
        </form>
      </section>
    </div>
  );
}
