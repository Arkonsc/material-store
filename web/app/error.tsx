"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="card space-y-4">
      <h1>Не удалось загрузить данные</h1>
      <p className="error">
        Проверьте запуск MCP-сервера и настройки подключения.
      </p>
      <button onClick={reset}>Повторить</button>
    </div>
  );
}
