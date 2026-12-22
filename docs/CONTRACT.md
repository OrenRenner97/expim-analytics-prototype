# CONTRACT — единый договор между агентами

Этот файл — источник истины. Если нужно что-то в нём поменять, сначала напиши @helo.
Каждый агент правит **только файлы своей зоны** (см. «Зоны»).

## Стек и стандарты
**Обязательно прочитать:** бэкенд — `docs/DEVELOPMENT_STANDARDS.md`, фронтенд — `docs/FRONTEND_STANDARDS.md`.

Три сервиса в `docker-compose.yml`:
| Сервис | Директория | Стек |
|---|---|---|
| `db` | — | PostgreSQL 16 |
| `api` | `backend/` | Python 3.12, FastAPI, SQLAlchemy 2.0 (sync, psycopg 3), Alembic, pydantic-settings; pytest, ruff, black, mypy strict; `uv` |
| `web` | `frontend/` | React 18 + TypeScript (strict), Vite, TanStack Query, Recharts, react-router; Vitest, ESLint, Prettier. В prod — nginx: раздаёт SPA и проксирует `/api/` в `api:8000` (один origin, CORS не нужен) |

- Схема БД: ORM-модели `backend/app/connectors/db/models.py` + миграции `backend/migrations/`. DDL (PostgreSQL) — `docs/schema.sql` (`make schema`).
- Запуск всего стека: `make up` → UI http://localhost:8080, API http://localhost:8000/docs. Разработка: `make db`, `make api` (:8000), `make web` (:5173, proxy /api → :8000).
- Тесты бэкенда — на настоящем Postgres (база `expim_test`), не на SQLite.

## Доменные правила
- Деньги хранятся в **копейках (BIGINT)**. API отдаёт **рубли** (number, 2 знака).
- Даты — `DATE` в БД, ISO `YYYY-MM-DD` в API. Тестовые данные — **декабрь 2026** (01.12 → `2026-12-01`).
- **FIFO**: для каждого товара партии сортируются по `(date, id)`, продажи — по `(date, id)`. Себестоимость продажи = сумма qty×unit_cost взятых партий. Результат пишется в `fifo_allocations`.
- **Пересчёт — полный детерминированный replay** FIFO после каждой записи (покрывает правки задним числом). На прототипе это мгновенно. Конкурентные записи сериализуются через `pg_advisory_xact_lock(FIFO_REBUILD_LOCK_ID)`, чтения не блокируются.
- **Продажа сверх остатка** (в том числе если партия поступила позже даты продажи) → HTTP 422 `INSUFFICIENT_STOCK` с понятным сообщением, данные не меняются (транзакция откатывается).
- **Фильтр периода** применяется к дате продажи (выручка, себестоимость, расходы) и к дате поступления (список поступлений). FIFO всегда считается по **всей** истории, иначе себестоимость будет неверной.
- **Остатки** — на текущий момент (или на `to`, если параметр задан): сумма остатков партий × unit_cost.
- Расходы привязаны к продаже (`expenses.sale_id`), типы: `commission`, `logistics`, `ads`.
- Маржинальность = profit / revenue × 100. При revenue = 0 → `null`.
- Возвраты (stretch): уменьшают выручку и себестоимость продажи, товар возвращается в остаток по себестоимости исходных партий.

## Эталонные цифры на сиде (обязательны в тестах)
| | Выручка | Себестоимость FIFO | Расходы | Прибыль | Маржа |
|---|---|---|---|---|---|
| A / Ozon (05.12, 2 шт) | 3000 | 1800 (800+1000) | 550 | 650 | 21.67% |
| A / WB (06.12, 1 шт) | 1500 | 1000 | 300 | 200 | 13.33% |
| Б / Ozon (07.12, 2 шт) | 2400 | 1200 | 440 | 760 | 31.67% |
| **Итого** | **6900** | **4000** | **1290** (комиссии 690, логистика 270, реклама 330) | **1610** | **23.33%** |

Остатки: A — 1 шт × 1000 = 1000; Б — 3 шт × 600 = 1800; **итого 2800 ₽**.
По товарам: A — прибыль 850 (18.89%), Б — 760 (31.67%). По площадкам: Ozon — 1410 (26.11%), WB — 200 (13.33%).

## REST API (все суммы в рублях, префикс `/api/v1`)
Ниже пути даны без префикса: `/api/summary` означает `/api/v1/summary`. Плюс служебные `GET /health` и `GET /ready` (без префикса).
Общие query-параметры: `from`, `to` (ISO-дата, оба необязательны, включительно).

| Метод | Путь | Ответ |
|---|---|---|
| GET | `/api/products` | `[{id, sku, name, external_ids: {ozon, wb}}]` |
| GET | `/api/marketplaces` | `[{id, code, name}]` |
| GET | `/api/summary` | `{revenue, cogs, expenses: {commission, logistics, ads, total}, profit, margin_pct, stock_value, stock_qty, sales_count, period: {from, to}}` |
| GET | `/api/report?group=product\|marketplace\|product_marketplace` | `[{key, product_id?, product_name?, marketplace_code?, marketplace_name?, qty, revenue, cogs, commission, logistics, ads, expenses_total, profit, margin_pct}]` — **строится SQL-запросом из `sql/report.sql`** |
| GET | `/api/sales` | `[{id, date, marketplace_code, marketplace_name, product_id, product_name, qty, unit_price, revenue, cogs, expenses: {commission, logistics, ads, total}, profit, margin_pct}]` |
| GET | `/api/sales/{id}` | то же, плюс `allocations: [{purchase_id, purchase_date, qty, unit_cost, amount}]` и `expense_items: [{id, type, amount}]` — **детализация «из чего сложилась цифра»** |
| GET | `/api/purchases` | `[{id, date, product_id, product_name, qty, unit_cost, total, remaining_qty, remaining_value}]` |
| GET | `/api/stock` | `[{product_id, product_name, qty, value, avg_cost, lots: [{purchase_id, date, remaining_qty, unit_cost, value}]}]` |
| POST | `/api/purchases` | body `{product_id, date, qty, unit_cost}` → 201 + созданная запись |
| POST | `/api/sales` | body `{product_id, marketplace_code, date, qty, unit_price, commission?, logistics?, ads?}` → 201 + деталь продажи (как `/api/sales/{id}`); 422 при нехватке остатка |
| DELETE | `/api/sales/{id}`, `/api/purchases/{id}` | 204; удаление партии, которая уже списана в продажи, → 409 `LOT_ALREADY_ALLOCATED` |
| POST | `/api/demo/reset` | вернуть демо-данные (сид) |
| POST | `/api/integrations/{ozon\|wb}/sync` | (stretch) импорт мок-ответа из `app/mock_api/{mp}.json`, идемпотентно по `external_id`. Ответ `{received, inserted, updated, skipped}` |

Ошибки (единый формат): `{"error": {"code": "INSUFFICIENT_STOCK", "message": "текст на русском", "details": []}}`.
Коды: 404 `PRODUCT_NOT_FOUND`/`SALE_NOT_FOUND`/`PURCHASE_NOT_FOUND`/`MARKETPLACE_NOT_FOUND`, 409 `LOT_ALREADY_ALLOCATED`, 422 `VALIDATION_ERROR`/`INSUFFICIENT_STOCK`, 500 `INTERNAL_ERROR`.

## Зоны (кто что пишет)
- **helo (Claude) — лид/архитектор**: `docs/**`, `README.md`, `Makefile`, `.env.example`, `docker-compose.yml`, `backend/pyproject.toml`, `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`; **фундамент бэкенда**: `backend/app/core/**`, `backend/app/connectors/**`, `backend/migrations/**`, `backend/alembic.ini`. Интеграция, ревью, финальная проверка.
- **magi (Codex) — бэкенд**: `backend/app/{adapters,business,services,api}/**`, `backend/app/main.py`, `backend/app/mock_api/**`, `backend/sql/report.sql`, `backend/tests/**`.
- **lara (Cursor) — фронтенд**: `frontend/**`, кроме Dockerfile и nginx.conf. Старый `static/` удаляется после приёмки React-версии.

Файлы чужой зоны не трогаем. Нужна правка — пишем владельцу через hcom.
