import { listPrompts } from "@/lib/mcp";
import { Chat } from "@/components/chat";
export const dynamic = "force-dynamic";
export default async function ChatPage() {
  let result: Awaited<ReturnType<typeof listPrompts>>;
  try {
    result = await listPrompts();
  } catch (error) {
    return (
      <>
        <h1>Ассистент склада</h1>
        <p className="error">{(error as Error).message}</p>
      </>
    );
  }
  return (
    <>
      <h1>Ассистент склада</h1>
      <p className="muted mb-5">
        Спросите об остатках или поручите операцию. Выполнение видно в карточке
        инструмента.
      </p>
      <Chat
        prompts={result.prompts.map((p) => ({
          name: p.name,
          description: p.description || p.name,
        }))}
      />
    </>
  );
}
