import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import httpx2
import db
import operations as ops
import external


class WarehouseTests(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.path_patch = patch.object(db, "DB_PATH", Path(self.folder.name) / "test.sqlite")
        self.path_patch.start()
        db.init_db()
        self.mid = ops.create_material("Цемент", "кг", 10)["id"]

    def tearDown(self):
        self.path_patch.stop()
        self.folder.cleanup()

    def test_initial_balance_is_not_minimum(self):
        result = ops.create_material("Песок", "т", 1234.567)
        self.assertIn("Начальный остаток 0 т", result["message"])
        self.assertIn("Минимум на склад 1234.567 т", result["message"])

    def test_transfer_is_atomic_and_preserves_total(self):
        ops.movement("receipt", self.mid, 1, 0.3, "Приход")
        ops.movement("transfer", self.mid, 1, 0.1, "Перенос", 2)
        self.assertEqual([b["quantity"] for b in db.material_card(self.mid)["balances"]], [0.2, 0.1])
        before = db.material_card(self.mid)
        with self.assertRaises(ValueError):
            ops.movement("transfer", self.mid, 1, 1, "Недостаток", 2)
        self.assertEqual(db.material_card(self.mid), before)
        with self.assertRaises(ValueError):
            ops.movement("transfer", self.mid, 1, 0.1, "Несуществующий склад", 99)
        self.assertEqual(db.material_card(self.mid), before)

    def test_inventory_and_supply(self):
        ops.movement("inventory", self.mid, 1, 7.5, "Пересчёт")
        row = ops.supply_plan(1, self.mid, 2)[0]
        self.assertEqual((row["deficit"], row["supply"]), (2.5, 4.5))
        ops.movement("inventory", self.mid, 1, 0, "Пусто")
        self.assertEqual(db.material_card(self.mid)["balances"][0]["quantity"], 0)

    def test_invalid_input_and_parameterized_queries(self):
        for value in [-1, float("nan"), float("inf"), 0.0001, 1000001]:
            with self.assertRaises(ValueError): ops.amount(value)
        quoted = ops.create_material("Цемент'); DROP TABLE materials; --", "кг", 0)
        self.assertEqual(db.material_card(quoted["id"])["unit"], "кг")
        with self.assertRaises(ValueError): ops.create_material("Цемент", "кг", 0)
        with self.assertRaises(ValueError): ops.create_material("ЦЕМЕНТ", "кг", 0)


class ExternalTests(unittest.IsolatedAsyncioTestCase):
    async def test_errors_and_cache(self):
        real_client = httpx2.AsyncClient
        cases = [(httpx2.Response(503), "HTTP 503"), (httpx2.Response(200, text="{"), "некорректные")]
        for response, text in cases:
            external._cache.clear()
            with patch.object(httpx2, "AsyncClient", lambda **kw: real_client(transport=httpx2.MockTransport(lambda req: response), **kw)):
                with self.assertRaisesRegex(ValueError, text): await external.exchange_rate("USD")
        for exception, text in [(httpx2.ReadTimeout("test"), "вовремя"), (httpx2.ConnectError("test"), "недоступен")]:
            def fail(request): raise exception
            with patch.object(httpx2, "AsyncClient", lambda **kw: real_client(transport=httpx2.MockTransport(fail), **kw)):
                with self.assertRaisesRegex(ValueError, text): await external.exchange_rate("USD")
        external._cache.clear()
        calls = []
        def ok(request):
            calls.append(request)
            return httpx2.Response(200, json={"rates": {"RUB": 90}})
        with patch.object(httpx2, "AsyncClient", lambda **kw: real_client(transport=httpx2.MockTransport(ok), **kw)):
            self.assertFalse((await external.exchange_rate("USD"))["cached"])
            self.assertTrue((await external.exchange_rate("USD"))["cached"])
            self.assertEqual(len(calls), 1)


if __name__ == "__main__": unittest.main()
