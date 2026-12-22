# Стандарты разработки EXPIM — бэкенд (`backend/`)

Адаптация командного стандарта под прототип. Код, который им не соответствует, не проходит ревью.
Сознательные упрощения прототипа отмечены **[прототип]** вместе с тем, как это будет на проде.

## 1. Слои

```
Ручка (api) → Сервис (services) → Бизнес-логика (business) → Адаптер (adapters) → Коннектор (connectors)
```

| Слой | Пакет | Видит | Отвечает за |
|---|---|---|---|
| Ручка | `app/api/` | свой сервис | HTTP: парсинг `*Request`, возврат `*Out`. Без логики. |
| Сервис | `app/services/` | business | Оркестрация сценария, транзакция (unit of work), перевод `BusinessError` в HTTP через `@handle_business_errors`. |
| Бизнес | `app/business/` | adapters (через ABC) | Правила домена: FIFO, P&L, валидации остатков. Не знает про HTTP и SQL. |
| Адаптер | `app/adapters/` | connectors | Чтение и запись данных (SQLAlchemy, сырой SQL отчётов, мок-API). Без бизнес-правил. |
| Коннектор | `app/connectors/` | внешний мир | Engine/Session PostgreSQL (psycopg 3), ORM-модели, чтение мок-файлов API. Чистый IO. |

`app/core/` (config, exceptions, enums, types, constants, money, base, logging) доступен всем слоям.
Правила: одна ручка — один сервис; сервис не вызывает сервис; бизнес не импортирует `fastapi`/`sqlalchemy`.
Проверка: `tests/test_layers.py` разбирает импорты (ast) и роняет тесты при нарушении.

## 2. Классы и DI
- На всех слоях классы. Функции допустимы только как утилиты в `core/`.
- Адаптеры: ABC в `adapters/base.py` плюс реализация `Sql*Adapter`. Бизнес принимает ABC.
- Зависимости передаются через `__init__`. Глобальных инстансов адаптеров, сервисов и сессий нет. Глобальными могут быть только `Settings` (lru_cache) и `engine`/`sessionmaker`.
- **Composition root — только `app/api/deps.py`** (FastAPI `Depends`). Сессия создаётся на запрос.
- В тестах зависимости подменяются через `app.dependency_overrides` / `Settings`, а не через `mock.patch`.
- Логгер — миксин `Loggable` из `core/base.py`.

## 3. Исключения (`app/core/exceptions.py`)
`AppError` → `ConnectorError` / `AdapterError` (`EntityNotFoundError`, `DuplicateEntityError`) / `BusinessError` (`ValidationError`, `ConflictError`, `InsufficientStockError`, `NotFoundError`).
Каждый слой бросает свой тип, верхний переводит ошибку нижнего через `raise ... from exc`. В сервисе нет `try/except`, только декоратор `@handle_business_errors`. Ошибки инфраструктуры летят как 500.

## 4. Типизация и стиль
- Pydantic на входе и выходе API (`*Request`, `*Out`), между слоями — `@dataclass(frozen=True)`, без суффикса. Никаких `dict`/`tuple` между слоями, без `Any`/`cast`.
- Деньги: **внутри всегда `int` копейки** (`core/types.py: Kopecks = int`). Перевод в рубли — только в API-схемах (`core/money.py`).
- Enum'ы (`core/enums.py`): `MarketplaceCode`, `ExpenseType`, `ReportGroup`, `OperationSource`, `ErrorCode`. Магических строк и чисел нет.
- Код, комментарии и docstrings (Google style) — на английском. Пользовательские сообщения и `docs/` — на русском.
- Линтеры: ruff (E, W, F, I, N, UP, B, SIM, RUF), black (120), mypy strict. Метод — до ~30 строк.

## 5. Async
**[прототип]** Синхронный SQLAlchemy + psycopg 3, поэтому ручки и сервисы объявлены как обычные `def`: FastAPI выполняет их в threadpool и не блокирует event loop. Блокирующий IO внутри `async def` запрещён. Для нагрузки — `postgresql+psycopg` async / `AsyncSession` и async на всех слоях; переход локализован в коннекторе и адаптерах, бизнес-логика (FIFO, P&L) чистая и не меняется.

## 6. Структура (семантическая группировка по доменам)
Репозиторий — два сервиса: `backend/` и `frontend/` (+ `db` в compose).
```
backend/app/
├── core/            config, exceptions, enums, types, constants, money, base, logging
├── connectors/db/   engine/session factory, ORM-модели
├── adapters/        base.py (ABC) + catalog/ inventory/ sales/ analytics/ integrations/
├── business/        catalog/ inventory/ (FIFO) sales/ analytics/ integrations/ demo/
├── services/        common.py (@handle_business_errors) + те же домены
├── api/             router.py, deps.py, error_handlers.py, schemas/, <domain>/router.py
└── main.py          create_app()
backend/migrations/  Alembic
backend/sql/report.sql  отчётный SQL (читается адаптером analytics)
```
Новый домен — новая поддиректория на каждом слое. `__init__.py` реэкспортирует классы.

## 7. Конфигурация
Один класс `Settings` (pydantic-settings, префикс `EXPIM_`) в `core/config.py`, `get_settings()` через `lru_cache`. `os.environ` напрямую не читаем. Пример — `.env.example`.

## 8. Миграции (Alembic)
- Источник истины по схеме — **ORM-модели + миграции**. Одна миграция — одна логическая операция (по домену). Справочные данные — отдельной data-миграцией.
- `downgrade()` обязателен. Тест `upgrade head → downgrade base → upgrade head` проходит чисто.
- `docs/schema.sql` генерируется командой `alembic upgrade head --sql` и служит читаемым DDL для ревью.
- Демо-данные — это не миграция: сид `POST /api/v1/demo/reset` и `make seed`.

## 9. Транзакции
Одна пишущая операция — одна транзакция. Пишущие транзакции берут `pg_advisory_xact_lock(FIFO_REBUILD_LOCK_ID)`: полный FIFO-replay выполняется строго последовательно, чтения не блокируются; `statement_timeout` = 30 с (Settings). Запись факта и пересчёт FIFO коммитятся атомарно; при ошибке (нехватка остатка) откатывается всё. Идемпотентность импорта обеспечивают `UNIQUE(marketplace_id, external_id)` и upsert.

## 10. API
- Префикс `/api/v1/`. Каждая ручка: `summary`, `response_model`, коды ответов в OpenAPI (`/docs`).
- Ошибки: `{"error": {"code": "INSUFFICIENT_STOCK", "message": "текст на русском", "details": []}}`.
  404 `*_NOT_FOUND`, 409 `CONFLICT`/`LOT_ALREADY_ALLOCATED`, 422 `VALIDATION_ERROR`/`INSUFFICIENT_STOCK`, 500 `INTERNAL_ERROR`.
- `GET /health` (жив) и `GET /ready` (БД доступна, миграции применены).
- **[прототип]** Пагинации нет: данных десятки строк. На проде — cursor-based `{items, next_cursor, has_more}`, limit 20/100.

## 11. Логи
JSON Lines, `request_id` через middleware (ContextVar). Сервис пишет INFO (операция, duration), бизнес — WARNING при нарушении правила.

## 12. Тесты
- Golden-тест P&L на сиде (эталон в `docs/CONTRACT.md`) и unit-тесты FIFO (несколько партий, частичное списание, нехватка, партия задним числом, партия после даты продажи).
- API-тесты на настоящем PostgreSQL (база `expim_test`, миграции один раз на сессию, TRUNCATE между тестами): happy path, валидация, 404/422.
- `test_layers.py`, тест миграций.
- Именование: `test_<что>_<условие>_<результат>`.
- **[прототип]** Покрытие не форсим до 90%: приоритет — бизнес-логика и контракт API.

## 13. Фронтенд
Отдельный документ: [`FRONTEND_STANDARDS.md`](FRONTEND_STANDARDS.md).

## 14. Чего нет в прототипе и почему
Авторизация и роли, PHI, фоновые задачи и очередь (синхронизация с мок-API выполняется синхронно, на проде — job в очереди со статусом в БД и ответ 202), cursor-пагинация, ротация логов. Всё это описано в `docs/ANSWERS.md`.
