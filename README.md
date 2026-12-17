# Material Store

Учебный веб-ассистент для склада строительных материалов. Панель позволяет
вести учёт без модели. Чат выполняет те же действия через Ollama и MCP.
Простой вариант: два склада, один материал за операцию, без цен, пользователей,
поставщиков и сложных документов.

**Для защиты сначала прочитайте [DEFENSE.md](DEFENSE.md).** Результаты реальных
проверок: [JOURNAL.md](JOURNAL.md). Сверка с заданием: [REQUIREMENTS.md](REQUIREMENTS.md).

## Как устроено

```text
Браузер → Next.js :3000 → MCP Python :8000/mcp → SQLite
                   ↕             ↓
              Ollama :11434   Учебный API курса валют
```

Браузер не знает токен MCP. Next.js не читает SQLite. Числа считает Python,
модель выбирает инструменты и объясняет их результаты.

## Возможности сервера

| Вид | Имя | Действие | Подтверждение |
|---|---|---|---|
| Инструмент | `search_materials` | Поиск, ID, общий остаток | Нет |
| Инструмент | `add_material` | Создать материал, единицу и минимум | Нет |
| Инструмент | `receive_stock` | Приход | Да |
| Инструмент | `issue_stock` | Необратимый отпуск в объект | Да |
| Инструмент | `transfer_stock` | Перемещение между складами | Да |
| Инструмент | `inventory_stock` | Установить фактический остаток | Да |
| Инструмент | `calculate_supply` | Остатки, дефицит и поставка | Нет |
| Инструмент | `get_exchange_rate` | Курс USD/EUR/CNY к рублю | Нет |
| Ресурс | `warehouse://materials` | Последние 100 материалов | Нет |
| Шаблон ресурса | `warehouse://materials/{material_id}` | Карточка и 30 движений | Нет |
| Ресурс | `warehouse://reference` | Склады, единицы, правила | Нет |
| Промпт | `check_shortage(warehouse_id)` | Заготовка проверки склада | Нет |

Минимум материала действует **отдельно на каждом складе**.
Количество имеет точность 0,001 единицы. В базе оно умножено на 1000 и хранится
целым числом. Отрицательные остатки запрещены. Перемещение — одна транзакция:
либо обе записи выполнены, либо ни одной. Исправление учёта — новая операция,
история не удаляется. Время журнала — UTC (для Омска прибавить 6 часов).

## Запуск на этом компьютере

Зависимости и `qwen2.5:1.5b` уже установлены. Запустите Ollama и откройте
`START.cmd`, затем перейдите на http://127.0.0.1:3000.
Скрипт использует локально установленный Node 24, если он найден в `tmp/runtime`.
Оставьте окно запуска открытым. Для остановки нажмите Ctrl+C.
Если оба сервера уже запущены, скрипт только откроет страницу.

## Перенос на другой компьютер с Windows (PowerShell)

Установите Python 3.14, Node.js 24 (включая npm), Git и Ollama. Откройте
PowerShell в папке, где хотите разместить проект. Скачайте проект и
перейдите в его корень:

```powershell
git clone https://github.com/Arkonsc/material-store.git
Set-Location .\material-store
```

Для первого запуска выполните:

```powershell
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r .\mcp-server\requirements.txt
.\.venv\Scripts\python.exe .\setup.py
Push-Location .\web
npm ci
Pop-Location
ollama pull qwen2.5:1.5b
.\START.cmd
```

После сообщения «Склад открыт» перейдите на http://127.0.0.1:3000.
Оставьте окно запуска открытым. Без Ollama складской учёт работает,
а чат сообщает о недоступности модели.

Файл `mcp-server/warehouse.sqlite` содержит материалы и остатки. Он
исключён из GitHub. Если нужны данные с прежнего компьютера, скопируйте
этот файл в ту же папку **до запуска** на новом компьютере. Переносите
его после остановки сервера. Для пустой базы никаких дополнительных
команд не требуется. `seed_demo.py` добавляет демонстрационные данные
и при переносе существующей базы не нужен.

Папки `.venv`, `web/node_modules`, `web/.next` и файлы локальных
настроек также не хранятся в GitHub. `setup.py` создаёт новые локальные
настройки с согласованным токеном.

## Установка с нуля: Windows, macOS, Linux

Требуются **Python 3.14, Node.js 24, npm, Git и Ollama**. Проверка:
`python --version` (на macOS/Linux `python3 --version`), `node --version`.
Используйте обычный терминал, а не интерактивную консоль Python.

Скачайте репозиторий и перейдите в его корень. Затем:

**Windows / PowerShell**

```powershell
py -3.14 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r mcp-server/requirements.txt
python setup.py
python mcp-server/seed_demo.py
cd web
npm ci
cd ..
ollama pull qwen2.5:1.5b
python mcp-server/server.py
```

Если активация запрещена, вместо `python` вызывайте `.venv\Scripts\python.exe`.

**macOS / Linux**

```bash
python3.14 -m venv .venv
source .venv/bin/activate
python -m pip install -r mcp-server/requirements.txt
python setup.py
python mcp-server/seed_demo.py
cd web
npm ci
cd ..
ollama pull qwen2.5:1.5b
python mcp-server/server.py
```

При необходимости сначала запустите приложение Ollama или `ollama serve`
в отдельном терминале. Если Ollama уже слушает 11434, второй сервер не нужен.

**Второй терминал, все системы**

```text
cd web
npm run dev
```

Открыть http://127.0.0.1:3000. Страницы: `/`, `/materials`, `/materials/new`,
`/materials/ID`, `/reference`, `/chat`. Для остановки процессов, запущенных
в терминалах, нажмите Ctrl+C. `seed_demo.py` необязателен: без него база пустая.
База создаётся автоматически; повторное создание схемы не удаляет данные.

## Настройки

`setup.py` создаёт `mcp-server/.env` и `web/.env.local` с одинаковым случайным
токеном, существующие файлы не перезаписывает. Реальные файлы настроек
исключены из Git; образцы `.env.example` содержат заглушки.

| Переменная | Где | Назначение |
|---|---|---|
| `MCP_TOKEN` | Обе части | Один случайный секрет, минимум 24 символа |
| `MCP_URL` | web | `http://127.0.0.1:8000/mcp` |
| `LLM_PROVIDER` | web | `ollama`, либо `openai-compatible` |
| `LLM_MODEL` | web | `qwen2.5:1.5b` |
| `LLM_BASE_URL` | web | Для Ollama `http://127.0.0.1:11434`, без `/api` |
| `LLM_API_KEY` | web | Пусто для Ollama; ключ при облачном подключении |
| `EXTERNAL_API_BASE` | Python | `https://mocks.academy.sharapov.biz/er-api` |
| `EXTERNAL_TIMEOUT` | Python | Таймаут в секундах, по умолчанию 5 |
| `DB_PATH` | Python, необязательно | Другой файл базы; обычно рядом с server.py |

Для разового значения в PowerShell: `$env:MCP_TOKEN="ваш-случайный-токен"`.
В macOS/Linux: `MCP_TOKEN="ваш-случайный-токен" python mcp-server/server.py`.
Значения окружения имеют приоритет над `.env`. После смены настроек перезапустите
нужную часть приложения. Не создавайте `NEXT_PUBLIC_MCP_TOKEN`.

Выбрана локальная `qwen2.5:1.5b`: модель из раздела 2.3 занимает около 1 ГБ и умеет вызывать
инструменты, не требует платного API. Проверка: `ollama show qwen2.5:1.5b`
должна показать `tools`. Первый ответ медленнее из-за загрузки модели.
Для этой модели лучше давать по одной команде и сверять аргументы и результат в карточке вызова. Сложные условия она может пропустить.
Облачный адаптер оставлен по требованию, но здесь проверена только Ollama.

## Внешний сервис

Курс нужен для оценки импортной поставки: сумма в валюте × курс = сумма в рублях.
Источник: https://mocks.academy.sharapov.biz/er-api/v6/latest/USD.
Это учебные данные, кэшируются на 10 минут. Все обращения асинхронные через
httpx2, с таймаутом и `User-Agent: StudentWarehouse/1.0`.

Для проверки отказа замените базовый адрес на
`https://mocks.academy.sharapov.biz/er-api/_fault/503` (также `timeout`,
`garbage`, `reset`) и перезапустите Python. После проверки верните адрес.
На компьютере защиты сервис отвечал таймаутом. В [проверке Linux](https://github.com/Arkonsc/material-store/actions/runs/50094122303/job/154447948601)
получены учебный курс и все четыре управляемых отказа. Перед показом
запустите `python mcp-server/check_external.py` из корня проекта.
При таймауте покажите отказ в чате и продолжите работу со складом.

## Проверки

Из корня при работающем MCP-сервере:

```text
python mcp-server/check.py
python -m unittest discover -s mcp-server -p "test_*.py" -v
python mcp-server/check_external.py
cd web
npm run lint
npm run typecheck
npm run build
```

`check.py` создаёт отдельный материал и проверяет реальные HTTP-вызовы MCP.
Unit-тесты используют временную базу и подмену HTTP только внутри тестов.
Само приложение всегда обращается к настоящему MCP и внешнему API.

Для повторения журнала при работающих Next.js, MCP и Ollama:
`cd web`, затем `node scripts/check-suite.mjs`. Скрипт создаёт отдельный
тестовый материал, автоматически подтверждает операции **только с ним** и
сохраняет результаты в `tmp/checks/chat.jsonl`. Это тестовый клиент,
пользовательский чат всегда требует нажатия кнопки. История чата живёт в
памяти вкладки и очищается при обновлении; складские записи сохраняются.

## Перед сдачей

Сценарий демонстрации — [DEFENSE.md](DEFENSE.md).
[Публичный репозиторий](https://github.com/Arkonsc/material-store) содержит обе части проекта.
[Проверки Linux и macOS](https://github.com/Arkonsc/material-store/actions) запускают
сервер и панель из чистого клона. Чат с Ollama проверяется локально.

Точные версии из задания сохранены. `npm audit` сообщает об известных
уязвимостях закреплённых Next.js 16.3.0 и zod 4.4.3. Это локальная учебная
сборка, оба сервера слушают 127.0.0.1. Для сетевого размещения сначала
обновите зависимости и согласуйте отличие версий с руководителем.

Документация библиотек: [MCP Python](https://py.sdk.modelcontextprotocol.io/),
[AI SDK MCP](https://ai-sdk.dev/docs/ai-sdk-core/mcp-tools),
[Next.js](https://nextjs.org/docs), [Ollama](https://docs.ollama.com/).
