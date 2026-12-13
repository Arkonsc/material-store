"""8 инструментов, 3 ресурса и 1 промпт склада."""
import hmac
import json
import logging
import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).with_name(".env"))

from mcp.server import MCPServer
from mcp.server.auth.provider import AccessToken, TokenVerifier
from mcp.server.auth.settings import AuthSettings
from mcp.server.mcpserver.exceptions import ToolError
import db
import operations as ops
from external import exchange_rate

TOKEN = os.getenv("MCP_TOKEN", "")
if len(TOKEN) < 24 or TOKEN == "replace-with-long-random-token":
    raise RuntimeError("Задайте случайный MCP_TOKEN длиной не менее 24 символов в .env.")


class WarehouseTokenVerifier(TokenVerifier):
    async def verify_token(self, token: str) -> AccessToken | None:
        if hmac.compare_digest(token, TOKEN):
            return AccessToken(token=token, client_id="warehouse", scopes=["warehouse"])
        return None


mcp = MCPServer("Склад стройматериалов", token_verifier=WarehouseTokenVerifier(),
                auth=AuthSettings(issuer_url="http://127.0.0.1:8000",
                                  resource_server_url="http://127.0.0.1:8000/mcp",
                                  required_scopes=["warehouse"]))


def run_operation(function, *args):
    try:
        result = function(*args)
        logging.getLogger("warehouse").info("tool=%s completed", function.__name__)
        return result
    except ValueError as exc:
        raise ToolError(str(exc)) from None


@mcp.tool()
def search_materials(query: str = "") -> str:
    """Найти материалы по части названия и узнать их ID и общий остаток. Пустая строка показывает до 50 материалов."""
    if len(query) > 120:
        raise ToolError("Поисковая строка не должна превышать 120 символов.")
    with db.connection() as conn:
        rows = conn.execute("""
            SELECT m.id, m.name, m.unit, m.minimum / 1000.0 AS minimum,
                   COALESCE(SUM(b.quantity), 0) / 1000.0 AS total
            FROM materials m LEFT JOIN balances b ON b.material_id=m.id
            WHERE instr(lower(m.name), lower(?)) > 0 GROUP BY m.id LIMIT 50
        """, (query,)).fetchall()
    # SQLite lower не приводит кириллицу; casefold-поиск ниже применяется ко всем именам.
    with db.connection() as conn:
        names = conn.execute("SELECT id, name FROM materials ORDER BY id LIMIT 1000").fetchall()
    ids = {r["id"] for r in names if query.casefold() in r["name"].casefold()}
    rows = [r for r in db.material_rows() if r["id"] in ids][:50]
    if not rows:
        return "Материалы не найдены."
    return "\n".join(f'ID {r["id"]}: {r["name"]}; всего {r["total"]:g} {r["unit"]}; минимум на склад {r["minimum"]:g}.' for r in rows)


@mcp.tool()
def add_material(name: str, unit: str, minimum: float = 0) -> dict:
    """Создать материал с единицей измерения и минимальным остатком для каждого склада. Остаток при создании равен нулю."""
    return run_operation(ops.create_material, name, unit, minimum)


@mcp.tool()
def receive_stock(material_id: int, warehouse_id: int, quantity: float, note: str) -> dict:
    """Оприходовать положительное количество материала на склад. note — основание поступления. Требует подтверждения человека."""
    return run_operation(ops.movement, "receipt", material_id, warehouse_id, quantity, note)


@mcp.tool()
def issue_stock(material_id: int, warehouse_id: int, quantity: float, object_name: str) -> dict:
    """Отпустить материал со склада на строительный объект. object_name — название объекта. Остаток не может стать отрицательным. Требует подтверждения."""
    return run_operation(ops.movement, "issue", material_id, warehouse_id, quantity, object_name)


@mcp.tool()
def transfer_stock(material_id: int, warehouse_id: int, destination_id: int, quantity: float) -> dict:
    """Переместить материал между разными складами. Списать и зачислить в одной транзакции. Требует подтверждения."""
    return run_operation(ops.movement, "transfer", material_id, warehouse_id, quantity, "Перемещение", destination_id)


@mcp.tool()
def inventory_stock(material_id: int, warehouse_id: int, actual_quantity: float, note: str) -> dict:
    """Провести инвентаризацию: установить фактически пересчитанный остаток, включая ноль. Разницу записать в журнал. Требует подтверждения."""
    return run_operation(ops.movement, "inventory", material_id, warehouse_id, actual_quantity, note)


@mcp.tool()
def calculate_supply(warehouse_id: int, material_id: int = 0, demand: float = 0) -> dict:
    """Рассчитать остаток, дефицит до минимума и объём поставки. material_id=0 — все материалы. demand — дополнительная потребность одного материала. Ничего не изменяет."""
    return {"items": run_operation(ops.supply_plan, warehouse_id, material_id, demand),
            "formula": "Поставка = max(0, минимум + потребность - остаток)"}


@mcp.tool()
async def get_exchange_rate(currency: str = "USD") -> dict:
    """Получить из внешнего учебного API курс USD, EUR или CNY к рублю для оценки стоимости поставки. Ничего не изменяет."""
    try:
        return await exchange_rate(currency)
    except ValueError as exc:
        raise ToolError(str(exc)) from None


@mcp.resource("warehouse://materials")
def materials_resource() -> str:
    """Список до 100 материалов с общими остатками."""
    return json.dumps(db.material_rows(), ensure_ascii=False)


@mcp.resource("warehouse://materials/{material_id}")
def card_resource(material_id: int) -> str:
    """Материал, остатки по складам и последние 30 движений."""
    return json.dumps(run_operation(db.material_card, material_id), ensure_ascii=False)


@mcp.resource("warehouse://reference")
def reference_resource() -> str:
    """Склады, единицы измерения и правила учёта."""
    return json.dumps(db.reference(), ensure_ascii=False)


@mcp.prompt()
def check_shortage(warehouse_id: str) -> str:
    """Проверить дефицит и предложить поставку на выбранный склад."""
    if warehouse_id not in ("1", "2"):
        raise ValueError("Укажите ID склада 1 или 2.")
    return f"Рассчитай остатки, дефицит и объём поставки для склада ID {warehouse_id}. Данные не изменяй."


if __name__ == "__main__":
    db.init_db()
    mcp.run(transport="streamable-http", host="127.0.0.1", port=8000)
