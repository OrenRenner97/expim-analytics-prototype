# EXPIM — прототип управленческой аналитики

[![CI](https://github.com/OrenRenner97/expim-analytics-prototype/actions/workflows/ci.yml/badge.svg)](https://github.com/OrenRenner97/expim-analytics-prototype/actions/workflows/ci.yml)

Модуль внутренней системы для бизнеса на Ozon и Wildberries: товарный учёт, **себестоимость по FIFO**, остатки и их стоимость, выручка, расходы, прибыль и маржинальность **по товарам и площадкам**, детализация любой цифры до операций и партий.

> Тестовое задание EXPIM: задание 1 — архитектура, задание 2 — работающий прототип, задание 3 — развитие и эксплуатация. Где что лежит — в разделе [Навигация по заданию](#навигация-по-заданию).

---

## Быстрый старт

Нужен только **Docker** (Compose v2).

```bash
git clone https://github.com/OrenRenner97/expim-analytics-prototype.git expim && cd expim
cp .env.example .env      # необязательно: значения по умолчанию рабочие
make up                   # = docker compose up --build -d
```

| Что | Адрес |
|---|---|
| **Дашборд собственника** | http://localhost:8080 |
| **API + OpenAPI (Swagger)** | http://localhost:8000/docs |
| **C4-архитектура** (Structurizr: диаграммы, ADR, документация) | http://localhost:8081 — стартует ~1 мин после `make up` |
| PostgreSQL | `localhost:5432`, БД/логин/пароль `expim` |

При первом старте API применяет миграции и загружает в пустую БД данные из задания. Вернуть их в любой момент можно кнопкой «Сбросить демо-данные» в интерфейсе или запросом `POST /api/v1/demo/reset`.

Остановить: `make down`. Остановить и удалить данные: `docker compose down -v`.

---

## Сервисы

```
                ┌──────────────────────── docker compose (project: expim) ────────────────────────┐
  браузер ──►   │  web :8080  ──/api/*──►  api :8000  ──►  db :5432          c4 :8081             │
                │  nginx + React SPA       FastAPI         PostgreSQL 16      Structurizr (C4)     │
                └──────────────────────────────────────────────────────────────────────────────────┘
```

| Сервис | Директория | Стек | Назначение |
|---|---|---|---|
| **web** | [`frontend/`](frontend/) | React 18, TypeScript strict, Vite, TanStack Query, Recharts; в образе — nginx | Дашборд. nginx раздаёт SPA и проксирует `/api/*` в `api` — один origin, без CORS |
| **api** | [`backend/`](backend/) | Python 3.12, FastAPI, SQLAlchemy 2, Alembic, psycopg 3 | REST `/api/v1`, FIFO, P&L, интеграции. `/health`, `/ready`, OpenAPI на `/docs`. На старте — `alembic upgrade head` |
| **db** | — | PostgreSQL 16 | Факты, справочники, производные данные (FIFO), сырой слой интеграций. Volume `pg-data` |
| **c4** | [`docs/c4/`](docs/c4/) | Structurizr | Интерактивная C4-модель: 13 диаграмм, 8 ADR, документация |

Порты и креды настраиваются в [`.env.example`](.env.example) (`WEB_PORT`, `API_PORT`, `C4_PORT`, `POSTGRES_*`).

---

## Как проверить (на демо-данных и на изменённых)

**Эталон на данных задания** (посчитан вручную, закреплён golden-тестами):

| | Выручка | Себестоимость FIFO | Расходы | Прибыль | Маржа |
|---|---|---|---|---|---|
| Товар А / Ozon, 2 шт | 3 000 | 1 800 (800 + 1 000) | 550 | 650 | 21,67 % |
| Товар А / WB, 1 шт | 1 500 | 1 000 | 300 | 200 | 13,33 % |
| Товар Б / Ozon, 2 шт | 2 400 | 1 200 (2 × 600) | 440 | 760 | 31,67 % |
| **Итого** | **6 900 ₽** | **4 000 ₽** | **1 290 ₽** | **1 610 ₽** | **23,33 %** |

Деньги в остатках: **2 800 ₽** (А: 1 × 1 000, Б: 3 × 600).

**Сценарии:**
1. **Утренний взгляд собственника.** «Обзор»: KPI, прибыль по товарам, расходы по площадкам, матрица товар × площадка.
2. **Из чего сложилась цифра.** Клик «Из чего сложилось» на любой KPI → продажи с разложением «выручка − себестоимость − расходы» → клик по продаже → FIFO-партии и статьи расходов.
3. **Поступление задним числом.** «Поступления» → добавить «Товар А, 30.11.2026, 2 шт × 500 ₽». FIFO пересчитается: продажа 05.12 спишется из новой дешёвой партии, себестоимость станет **3 000 ₽**, прибыль **2 610 ₽**, остатки **4 800 ₽**.
4. **Продажа сверх остатка.** «Продажи» → «Товар Б, 10 шт» → понятная ошибка у формы: «нужно 10 шт., доступно 3 шт.». Данные не меняются.
5. **Новая продажа.** «Товар Б, WB, 08.12.2026, 1 × 1 300 ₽, комиссия 130, логистика 60» — все показатели и графики пересчитаются сразу.
6. **Фильтр периода.** 06.12–06.12 → только продажа WB (прибыль 200 ₽). Остатки показываются на конец периода (4 000 ₽). Период хранится в URL, ссылкой можно поделиться.
7. **Интеграции.** «Синхронизировать Ozon» дважды: первый раз `inserted: 1`, второй `skipped: 1`, дублей нет.
8. **Конкурентность.** Параллельные продажи последней единицы: проходит ровно одна, остальные получают 422 (есть тест).

Те же проверки через API: http://localhost:8000/docs.

---

## Локальная разработка

Нужны Python 3.12 + [uv](https://docs.astral.sh/uv/), Node 22, Docker (для PostgreSQL).

```bash
make install   # зависимости backend (uv sync) и frontend (npm ci)
make api       # PostgreSQL в Docker + миграции + uvicorn --reload на :8000
make web       # Vite на :5173 с proxy /api → :8000
```

| Команда | Что делает |
|---|---|
| `make check` | всё, что гоняет CI: ruff, black, mypy strict, pytest; eslint, tsc, vitest |
| `make test` | тесты backend (на реальном PostgreSQL, отдельная БД `expim_test`) и frontend |
| `make lint` / `make typecheck` | линтеры / типы обеих частей |
| `make schema` | перегенерировать [`docs/schema.sql`](docs/schema.sql) (DDL PostgreSQL) из миграций |
| `make logs` | логи api и web (JSON Lines с `request_id`) |

CI: [`.github/workflows/ci.yml`](.github/workflows/ci.yml). Бэкенд на PostgreSQL-сервисе: ruff, black, mypy, цикл миграций upgrade → check → downgrade → upgrade, pytest. Фронтенд: typecheck, lint, format, test, build. Плюс сборка Docker-образов.

---

## Архитектура

**Бэкенд**: `api → services → business → adapters → connectors`. Жёсткие границы проверяет `tests/test_layers.py`.
- Классы, ABC для адаптеров и коннекторов, DI только в `api/deps.py`, исключения по слоям, единый формат ошибок `{"error": {"code", "message", "details"}}`.
- **Деньги** хранятся как `BIGINT` копейки, float нигде не используется.
- **FIFO** — детерминированный replay по всей истории после каждой записи. Поэтому правки задним числом считаются корректно. Результат лежит в `fifo_allocations` и объясняет себестоимость до партии.
- Пишущие транзакции сериализуются через `pg_advisory_xact_lock`.
- **Интеграции**: сырой слой `raw_api_events` (JSONB, версии по хешу), upsert фактов по `(marketplace_id, external_id)`. Источник спрятан за `MarketplaceApiConnector`, сейчас за ним мок, на проде будет HTTP-клиент.

**Фронтенд**: `pages → hooks → api`. Границы проверяют `src/layers.test.ts` и ESLint.
- TanStack Query: после любой мутации инвалидируется вся аналитика, это и есть автопересчёт.
- Фильтры и детализация хранятся в URL.
- CSS Modules + токены, mobile-first, четыре состояния у каждого экрана (загрузка, ошибка, пусто, данные).

Подробно — [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) и C4-модель на http://localhost:8081.

```
.
├── backend/                 # сервис api
│   ├── app/
│   │   ├── api/             # роутеры, Pydantic-схемы, deps.py (DI), обработчики ошибок
│   │   ├── services/        # оркестрация, транзакции
│   │   ├── business/        # FifoEngine, P&L, правила домена
│   │   ├── adapters/        # SQL-доступ (ABC + Sql*)
│   │   ├── connectors/      # PostgreSQL, мок API маркетплейсов, файлы
│   │   ├── core/            # settings, exceptions, enums, money, logging
│   │   └── mock_api/        # демо-данные и мок-ответы Ozon/WB
│   ├── migrations/          # Alembic 0001…0006
│   ├── sql/report.sql       # отчётный SQL (P&L)
│   ├── tests/               # golden P&L, FIFO, API, слои, миграции, конкурентность, sync
│   └── Dockerfile
├── frontend/                # сервис web
│   ├── src/{pages,hooks,api,components,lib}/
│   ├── nginx.conf
│   └── Dockerfile
├── docs/
│   ├── ARCHITECTURE.md      # задание 1
│   ├── ANSWERS.md           # задание 3 + статус
│   ├── CONTRACT.md          # REST API и доменные правила
│   ├── DEVELOPMENT_STANDARDS.md / FRONTEND_STANDARDS.md
│   ├── schema.sql           # DDL PostgreSQL (генерируется)
│   └── c4/                  # Structurizr DSL, ADR, документация
├── .github/workflows/ci.yml
├── docker-compose.yml
├── Makefile
└── .env.example
```

---

## Навигация по заданию

| Пункт ТЗ | Где |
|---|---|
| **1.** Сущности, связи, структура БД | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) §3–4 (ER-диаграмма), [`docs/schema.sql`](docs/schema.sql), [`models.py`](backend/app/connectors/db/models.py), [миграции](backend/migrations/versions/), C4 → *DB-Schema* |
| **1.** Связь поступлений, товаров, продаж и финансов | `ARCHITECTURE.md` §4, C4 → *Create-Sale* |
| **1.** Интеграция с Ozon и WB | `ARCHITECTURE.md` §5, C4 → *API-Integrations*, *Sync-Marketplace*, ADR 0005 |
| **1.** Подключение новых модулей | `ARCHITECTURE.md` §6, ADR 0001, 0007 |
| **1.** Схема архитектуры и обоснование | `ARCHITECTURE.md` §2, §7; C4 (13 диаграмм); [ADR](docs/c4/adrs/) |
| **2.** Работающий прототип | `make up` → http://localhost:8080 |
| **2.** SQL-запрос отчётности | [`backend/sql/report.sql`](backend/sql/report.sql) — его выполняет `SqlAnalyticsAdapter` для `/api/v1/report` и `/summary` |
| **2.** Автотесты бизнес-логики | [`backend/tests/`](backend/tests/): golden P&L, FIFO (несколько партий, задним числом, нехватка, партия позже продажи), конкурентность, идемпотентность; `frontend/src/**/*.test.ts(x)` |
| **3.** Интеграции, производительность, стабильность, ИИ, улучшения | [`docs/ANSWERS.md`](docs/ANSWERS.md) |
| Что сделано, ограничения, дальнейшие шаги | [`docs/ANSWERS.md` → Статус](docs/ANSWERS.md#статус) |
