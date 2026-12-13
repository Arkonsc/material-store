"""Необязательные демонстрационные материалы. Повторный запуск их не меняет."""
from db import connection, init_db
from operations import create_material, movement

init_db()
for name, unit, minimum, initial in [("Цемент М500", "мешок", 10, 20), ("Кирпич", "шт", 100, 80), ("Песок речной", "т", 5, 2)]:
    with connection() as db:
        exists = db.execute("SELECT 1 FROM materials WHERE name=?", (name,)).fetchone()
    if not exists:
        material_id = create_material(name, unit, minimum)["id"]
        movement("receipt", material_id, 1, initial, "Учебные начальные остатки")
        print(f"Создан {name}, ID {material_id}.")
print("Демонстрационные данные готовы.")
