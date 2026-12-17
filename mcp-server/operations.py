import sqlite3
from decimal import Decimal, InvalidOperation
from db import connection, reference


def amount(value: float, *, zero: bool = False) -> int:
    try:
        number = Decimal(str(value))
        if not number.is_finite() or number < 0 or number > 1_000_000:
            raise ValueError()
        scaled = number * 1000
        if scaled != scaled.to_integral_value() or (number == 0 and not zero):
            raise ValueError()
        return int(scaled)
    except (InvalidOperation, ValueError):
        raise ValueError("Количество: положительное число до 1 000 000, не более 3 знаков после запятой." +
                         (" Допускается ноль." if zero else "")) from None


def text(value: str, label: str, limit: int = 120) -> str:
    value = value.strip()
    if not value or len(value) > limit:
        raise ValueError(f"{label}: от 1 до {limit} символов.")
    return value


def create_material(name: str, unit: str, minimum: float):
    name = text(name, "Название")
    if unit not in reference()["units"]:
        raise ValueError("Выберите единицу из справочника.")
    minimum_value = amount(minimum, zero=True)
    try:
        with connection() as db:
            db.execute("BEGIN IMMEDIATE")
            if db.execute("SELECT 1 FROM materials WHERE casefold(name)=casefold(?)", (name,)).fetchone():
                raise ValueError("Материал с таким названием уже существует.")
            cursor = db.execute("INSERT INTO materials(name, unit, minimum) VALUES (?, ?, ?)",
                                (name, unit, minimum_value))
            return {
                "id": cursor.lastrowid,
                "message": f"Материал «{name}» создан. Начальный остаток 0 {unit}. "
                           f"Минимум на склад {minimum_value / 1000:.12g} {unit}.",
            }
    except sqlite3.IntegrityError:
        raise ValueError("Материал с таким названием уже существует.") from None


def movement(kind: str, material_id: int, warehouse_id: int, quantity: float,
             note: str, destination_id: int | None = None):
    value = amount(quantity, zero=kind == "inventory")
    note = text(note, "Основание / объект", 200)
    with connection() as db:
        db.execute("BEGIN IMMEDIATE")
        if not db.execute("SELECT 1 FROM materials WHERE id=?", (material_id,)).fetchone():
            raise ValueError("Материал не найден. Проверьте ID.")
        warehouses = [warehouse_id] + ([destination_id] if kind == "transfer" else [])
        if kind == "transfer" and destination_id == warehouse_id:
            raise ValueError("Склад назначения должен отличаться от склада отправления.")
        for wid in warehouses:
            if not db.execute("SELECT 1 FROM warehouses WHERE id=?", (wid,)).fetchone():
                raise ValueError("Склад не найден. Проверьте ID склада.")
            db.execute("INSERT OR IGNORE INTO balances VALUES (?, ?, 0)", (material_id, wid))
        current = db.execute("SELECT quantity FROM balances WHERE material_id=? AND warehouse_id=?",
                             (material_id, warehouse_id)).fetchone()[0]
        if kind in ("issue", "transfer") and current < value:
            raise ValueError(f"Недостаточно материала: остаток {current / 1000:g}, запрошено {quantity:g}.")
        delta = {"receipt": value, "issue": -value, "transfer": -value,
                 "inventory": value - current}[kind]
        changes = [(warehouse_id, delta)]
        if kind == "transfer":
            changes.append((destination_id, value))
            note = f"{warehouse_id} → {destination_id}. {note}"
        for wid, change in changes:
            db.execute("UPDATE balances SET quantity=quantity+? WHERE material_id=? AND warehouse_id=?",
                       (change, material_id, wid))
            db.execute("INSERT INTO movements(material_id, warehouse_id, kind, delta, note) VALUES (?, ?, ?, ?, ?)",
                       (material_id, wid, kind, change, note))
        return {"message": "Операция записана.", "quantity": (current + delta) / 1000,
                "delta": delta / 1000}


def supply_plan(warehouse_id: int, material_id: int = 0, demand: float = 0):
    demand_value = amount(demand, zero=True)
    if demand_value and not material_id:
        raise ValueError("Для дополнительной потребности укажите ID материала.")
    with connection() as db:
        if not db.execute("SELECT 1 FROM warehouses WHERE id=?", (warehouse_id,)).fetchone():
            raise ValueError("Склад не найден.")
        rows = db.execute("""
            SELECT m.id, m.name, m.unit, m.minimum, COALESCE(b.quantity, 0) AS quantity
            FROM materials m LEFT JOIN balances b ON b.material_id=m.id AND b.warehouse_id=?
            WHERE (?=0 OR m.id=?) ORDER BY m.id LIMIT 100
        """, (warehouse_id, material_id, material_id)).fetchall()
        if material_id and not rows:
            raise ValueError("Материал не найден.")
        return [{"id": r["id"], "name": r["name"], "unit": r["unit"],
                 "quantity": r["quantity"] / 1000, "minimum": r["minimum"] / 1000,
                 "deficit": max(0, r["minimum"] - r["quantity"]) / 1000,
                 "supply": max(0, r["minimum"] + demand_value - r["quantity"]) / 1000} for r in rows]
