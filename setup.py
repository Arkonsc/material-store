"""Создаёт локальные настройки, не перезаписывая существующие."""
from pathlib import Path
import secrets
from dotenv import dotenv_values

root = Path(__file__).resolve().parent
server_env = root / "mcp-server" / ".env"
web_env = root / "web" / ".env.local"
token = dotenv_values(server_env).get("MCP_TOKEN") or secrets.token_urlsafe(32)
for template, target in [(root / "mcp-server" / ".env.example", server_env),
                         (root / "web" / ".env.example", web_env)]:
    if not target.exists():
        target.write_text(template.read_text(encoding="utf-8").replace("replace-with-long-random-token", token), encoding="utf-8")
        print(f"Создан {target.name}; токен скрыт.")
print("Настройки готовы. База создаётся при первом запуске сервера.")
