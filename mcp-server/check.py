"""Приёмка через настоящий HTTP MCP. Создаёт отдельный тестовый материал."""
import asyncio
import json
import os
import uuid
from pathlib import Path
import httpx2
from dotenv import load_dotenv
from mcp import Client
from mcp.client.streamable_http import streamable_http_client

load_dotenv(Path(__file__).with_name(".env"))


async def main():
    url = os.getenv("MCP_URL", "http://127.0.0.1:8000/mcp")
    async with httpx2.AsyncClient(timeout=15, trust_env=False) as http:
        response = await http.post(url, json={})
        assert response.status_code == 401, response.status_code
    async with httpx2.AsyncClient(headers={"Authorization": f"Bearer {os.environ['MCP_TOKEN']}"}, timeout=15, trust_env=False) as http:
        async with Client(streamable_http_client(url, http_client=http)) as client:
            tools = await client.list_tools()
            assert len(tools.tools) == 8
            result = await client.call_tool("add_material", {"name": f"Проверка {uuid.uuid4().hex[:8]}", "unit": "кг", "minimum": 10})
            assert not result.is_error, result
            material_id = json.loads(result.content[0].text)["id"]
            args = {"material_id": material_id, "warehouse_id": 1}
            for name, extra in [
                ("receive_stock", {"quantity": 20, "note": "Проверка"}),
                ("issue_stock", {"quantity": 5, "object_name": "Объект А"}),
                ("transfer_stock", {"quantity": 3, "destination_id": 2}),
                ("inventory_stock", {"actual_quantity": 7.5, "note": "Пересчёт"})]:
                result = await client.call_tool(name, {**args, **extra})
                assert not result.is_error, result
            result = await client.call_tool("issue_stock", {**args, "quantity": 99, "object_name": "Недостаток"})
            assert result.is_error
            result = await client.call_tool("calculate_supply", {**args, "demand": 2})
            plan = json.loads(result.content[0].text)["items"][0]
            assert (plan["quantity"], plan["deficit"], plan["supply"]) == (7.5, 2.5, 4.5), plan
            result = await client.read_resource(f"warehouse://materials/{material_id}")
            card = json.loads(result.contents[0].text)
            assert card["balances"][1]["quantity"] == 3
            assert len(card["movements"]) == 5
            await client.read_resource("warehouse://materials")
            await client.read_resource("warehouse://reference")
            await client.get_prompt("check_shortage", {"warehouse_id": "1"})
            print("PASS: 401, 8 tools, resources, prompt, receipt, issue, transfer, inventory, deficit, supply, rejection.")


if __name__ == "__main__":
    asyncio.run(main())

