# Задание 1. Архитектура и структура данных

## 1. Принципы

1. **Факты отдельно, расчёты отдельно.** Поступления, продажи, возвраты и расходы хранятся как исходные операции (facts). Себестоимость FIFO, остатки и отчёты — *производные* данные. Их всегда можно пересчитать из фактов, поэтому правка задним числом не ломает систему: её достаточно пересчитать.
2. **Единый товар, разные идентификаторы.** Внутренний `products.sku` — единственный ключ товара. Идентификаторы Ozon (`offer_id`/`sku`) и WB (`nmId`) лежат в таблице соответствий `product_marketplace_ids`. Модули аналитики ничего не знают о форматах маркетплейсов.
3. **Интеграции через слой сырых данных.** Ответ API сначала сохраняется как есть (`raw_api_events`), затем нормализуется в факты с upsert по `(marketplace_id, external_id)`. Повторная загрузка ничего не дублирует.
4. **Деньги в целых копейках.** Никаких float в расчётах.
5. **Модульный монолит.** Одна БД и одна кодовая база, модули с явными границами (catalog, inventory, sales, finance, integrations, analytics). На текущем масштабе микросервисы — лишняя сложность.

## 2. Схема архитектуры

> Детальная интерактивная модель **C4** (Structurizr): System Context → Containers → Components (API по слоям, SPA, схема БД) → Dynamic-сценарии (добавление продажи, синхронизация, открытие дашборда) → Deployment (local / production target), плюс 8 ADR. Исходник — [`docs/c4/workspace.dsl`](c4/workspace.dsl), просмотр — `docker compose up -d c4` → http://localhost:8081.

Обзорная схема:

```mermaid
flowchart LR
    subgraph EXT[Внешние источники]
        OZ[Ozon Seller API]
        WB[Wildberries API]
        MAN[Ручной ввод / 1С / Excel]
    end

    subgraph ING[Integrations]
        SCH[Планировщик<br/>cron / Airflow]
        CON[Коннекторы Ozon, WB<br/>пагинация, rate-limit, retry]
        RAW[(raw_api_events<br/>сырые ответы)]
        NORM[Нормализатор<br/>маппинг external_id → product<br/>upsert по external_id]
    end

    subgraph CORE[Ядро: единые данные — PostgreSQL]
        CAT[(Справочники<br/>products, marketplaces,<br/>product_marketplace_ids)]
        FACT[(Факты<br/>purchases, sales,<br/>returns, expenses)]
        FIFO[FIFO-движок<br/>детерминированный replay]
        ALLOC[(fifo_allocations<br/>производные)]
    end

    subgraph APP[Модули и потребители]
        API[сервис api: FastAPI<br/>REST /api/v1]
        UI[сервис web: React + TS, nginx<br/>дашборд собственника]
        REP[Отчёты SQL / витрины]
        AI[ИИ-ассистенты<br/>read-only доступ к API]
        NEXT[Будущие модули:<br/>закупки, склад, юнит-экономика]
    end

    OZ & WB --> CON
    SCH --> CON
    CON --> RAW --> NORM --> FACT
    MAN --> API --> FACT
    CAT --- NORM
    FACT --> FIFO --> ALLOC
    FACT & ALLOC & CAT --> REP --> API
    API --> UI
    API --> AI
    API --> NEXT
    FACT -. события 'data_changed' .-> FIFO
```

## 3. Сущности и связи

```mermaid
erDiagram
    products ||--o{ product_marketplace_ids : "имеет ID на площадках"
    marketplaces ||--o{ product_marketplace_ids : ""
    products ||--o{ purchases : "закупается партиями"
    products ||--o{ sales : "продаётся"
    marketplaces ||--o{ sales : "на площадке"
    sales ||--o{ returns : "может вернуться"
    sales ||--o{ expenses : "порождает расходы"
    marketplaces ||--o{ expenses : ""
    sales ||--o{ fifo_allocations : "списывает"
    purchases ||--o{ fifo_allocations : "из партии"
    marketplaces ||--o{ raw_api_events : "сырые данные"

    products {
        int id PK
        text sku UK
        text name
    }
    marketplaces {
        int id PK
        text code UK
        text name
    }
    product_marketplace_ids {
        int product_id FK
        int marketplace_id FK
        text external_id
    }
    purchases {
        int id PK
        int product_id FK
        date date
        int qty
        int unit_cost "копейки"
    }
    sales {
        int id PK
        int marketplace_id FK
        int product_id FK
        date date
        int qty
        int unit_price "копейки"
        text external_id "UK c marketplace_id"
    }
    returns {
        int id PK
        int sale_id FK
        date date
        int qty
    }
    expenses {
        int id PK
        int sale_id FK "NULL = расход периода"
        int marketplace_id FK
        text type "commission/logistics/ads/..."
        int amount
    }
    fifo_allocations {
        int sale_id FK
        int purchase_id FK
        int qty
        int unit_cost
    }
    raw_api_events {
        int id PK
        text endpoint
        text external_id
        text payload_hash
        json payload
    }
```

Полное SQL-описание: [`docs/schema.sql`](schema.sql) (сгенерирован из Alembic-миграций), ORM-модели — [`app/connectors/db/models.py`](../app/connectors/db/models.py). Отчётный запрос: [`sql/report.sql`](../sql/report.sql).

## 4. Как связаны поступления, товары, продажи и финансы

```
purchases (партия: товар, дата, qty, цена)
      │  FIFO-движок раскладывает каждую продажу по самым старым партиям с остатком
      ▼
fifo_allocations (sale_id, purchase_id, qty, unit_cost)   ← «из какой партии списан товар»
      ▲
sales (товар, площадка, дата, qty, цена) ──► expenses (комиссия, логистика, реклама по sale_id)

Прибыль продажи = qty·unit_price − Σ(allocations.qty·unit_cost) − Σ(expenses.amount)
Остаток партии  = purchases.qty − Σ(allocations.qty по партии)
Стоимость остатков = Σ остаток партии × unit_cost
```

Отсюда drill-down: любая цифра на дашборде раскладывается до конкретных строк продаж, партий и статей расходов.

**Почему FIFO пересчитывается полным replay, а не инкрементально.** Данные маркетплейсов меняются задним числом, поступление может быть внесено позже продажи. Инкрементальный FIFO в таких случаях копит ошибки. Полный детерминированный replay по товару (`ORDER BY date, id`) всегда даёт один и тот же правильный результат. На проде пересчёт идёт **только по затронутым товарам и начиная с даты изменения**, а не по всей базе (см. ANSWERS.md, «Производительность»).

## 5. Интеграция с Ozon и Wildberries

| Шаг | Что происходит |
|---|---|
| 1. Планировщик | Задачи по расписанию: продажи и отчёт о реализации (Ozon `/v3/finance/transaction/list`, WB `reportDetailByPeriod`), заказы, возвраты, остатки FBO. Окно загрузки — «последние N дней» с перекрытием, а не «с прошлого запуска», чтобы забирать правки задним числом. |
| 2. Коннектор | Отдельный адаптер на маркетплейс: авторизация, пагинация, rate-limit, retry с backoff. Отдаёт данные в общем внутреннем формате. |
| 3. Raw-слой | Ответ сохраняется в `raw_api_events` с хешем payload. Тот же payload второй раз не пишется, изменённый пишется новой версией. Это аудит и возможность перепроцессинга. |
| 4. Нормализация | `external_id → product_id` через `product_marketplace_ids`. Незамапленные товары идут в очередь «требует сопоставления», а не теряются молча. Upsert фактов по `UNIQUE(marketplace_id, external_id)`. |
| 5. Пересчёт | Изменённые факты вызывают событие `data_changed(product_id, from_date)`, по нему пересчитывается FIFO для товара начиная с этой даты. |
| 6. Сверка | Суммы загруженного за период сравниваются с итогами финансового отчёта маркетплейса. Расхождение сверх порога даёт алерт. |

В прототипе это сымитировано: мок-JSON ответов API и эндпоинт `POST /api/integrations/{ozon|wb}/sync` с идемпотентным импортом.

## 6. Расширяемость: новые модули без переработки основы

- **Новый источник данных** (Яндекс Маркет, 1С, банк) — это новый коннектор и строка в `marketplaces`. Ядро и отчёты не меняются.
- **Новый тип расхода** (хранение, штрафы, эквайринг) — новое значение `expenses.type`. Отчёт агрегирует по типу, схема не меняется. Расходы периода без привязки к продаже распределяются правилом аллокации (по выручке или по штукам).
- **Новые модули** (закупки и поставщики, складской учёт по складам, юнит-экономика, прогноз спроса) читают те же `products`/факты и добавляют свои таблицы со ссылками на ядро, не меняя существующие.
- **ИИ-ассистенты и агенты** получают read-only доступ к тем же API-эндпоинтам или витринам: «почему упала маржа товара A?» разбирается через ту же детализацию, что видит человек. Пишущие операции агентов идут через API с валидацией и подтверждением.
- **Событийная шина** (`data_changed`, `sale_imported`) позволяет подписывать модули (алерты, пересчёт витрин, уведомления), не трогая код источников.

## 7. Технические решения коротко

| Решение | Почему |
|---|---|
| Python + FastAPI | Быстрая разработка, автоматическая OpenAPI-документация (`/docs`), удобно для интеграций и ИИ-агентов. Код — слоями api → services → business → adapters → connectors (см. `DEVELOPMENT_STANDARDS.md`). |
| PostgreSQL 16 | Транзакции и CHECK/UNIQUE-ограничения на уровне БД, `DATE`/`BIGINT`/`JSONB` (сырые ответы API), advisory-lock для сериализации FIFO-пересчёта. На росте: партиционирование фактов по месяцу и материализованные витрины. |
| Сырой SQL вместо ORM для отчётов | Отчётные запросы прозрачны, их легко проверить и оптимизировать. |
| Два сервиса: `api` (FastAPI) и `web` (React + TypeScript, nginx) | Независимый деплой и масштабирование; фронт работает только через публичный API — тот же, что получат ИИ-агенты и будущие модули. nginx даёт один origin (без CORS) и кэширование статики. |
| TanStack Query + Recharts | Кэш и инвалидация серверных данных после мутаций (автопересчёт показателей), декларативные графики. |
| Копейки INTEGER | Финансовая точность. |
| Derived-таблица `fifo_allocations` | Себестоимость объяснима до партии и пересчитывается из фактов. |
