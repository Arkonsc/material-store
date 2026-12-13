"""SQLite: количества храним целыми тысячными долями единицы."""
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path

DB_PATH = Path(os.getenv("DB_PATH", str(Path(__file__).with_name("warehouse.sqlite"))))


@contextmanager
def connection():
    db = sqlite3.connect(DB_PATH, timeout=10)
    db.row_factory = sqlite3.Row
    db.create_function("casefold", 1, str.casefold)
    db.execute("PRAGMA foreign_keys = ON")
    try:
        with db:
            yield db
    finally:
        db.close()


def init_db():
    with connection() as db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS materials (
            id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE,
            unit TEXT NOT NULL, minimum INTEGER NOT NULL CHECK(minimum >= 0));
        CREATE TABLE IF NOT EXISTS warehouses (
            id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE);
        CREATE TABLE IF NOT EXISTS balances (
            material_id INTEGER REFERENCES materials(id),
            warehouse_id INTEGER REFERENCES warehouses(id),
            quantity INTEGER NOT NULL DEFAULT 0 CHECK(quantity >= 0),
            PRIMARY KEY(material_id, warehouse_id));
        CREATE TABLE IF NOT EXISTS movements (
            id INTEGER PRIMARY KEY, material_id INTEGER REFERENCES materials(id),
            warehouse_id INTEGER REFERENCES warehouses(id),
            kind TEXT NOT NULL, delta INTEGER NOT NULL,
            note TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
        """)
        db.executemany("INSERT OR IGNORE INTO warehouses VALUES (?, ?)",
                       [(1, "Основной"), (2, "Резервный")])


def material_rows():
    with connection() as db:
        return [dict(row) for row in db.execute("""
            SELECT m.id, m.name, m.unit, m.minimum / 1000.0 AS minimum,
                   COALESCE(SUM(b.quantity), 0) / 1000.0 AS total
            FROM materials m LEFT JOIN balances b ON b.material_id = m.id
            GROUP BY m.id ORDER BY m.id DESC LIMIT 100
        """)]


def material_card(material_id: int):
    with connection() as db:
        row = db.execute("SELECT id, name, unit, minimum / 1000.0 AS minimum FROM materials WHERE id=?",
                         (material_id,)).fetchone()
        if row is None:
            raise ValueError("Материал не найден. Проверьте ID.")
        card = dict(row)
        card["balances"] = [dict(r) for r in db.execute("""
            SELECT w.id, w.name, COALESCE(b.quantity, 0) / 1000.0 AS quantity
            FROM warehouses w LEFT JOIN balances b
            ON b.warehouse_id=w.id AND b.material_id=? ORDER BY w.id
        """, (material_id,))]
        card["movements"] = [dict(r) for r in db.execute("""
            SELECT id, warehouse_id, kind, delta / 1000.0 AS delta, note, created_at
            FROM movements WHERE material_id=? ORDER BY id DESC LIMIT 30
        """, (material_id,))]
        return card


def reference():
    with connection() as db:
        return {"warehouses": [dict(r) for r in db.execute("SELECT * FROM warehouses")],
                "units": ["шт", "кг", "т", "м", "м2", "м3", "мешок"],
                "rules": "Минимум задан для каждого склада отдельно. Точность: 0,001 единицы. Время журнала: UTC."}
