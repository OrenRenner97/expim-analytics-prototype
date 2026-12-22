/*
 * EXPIM — C4-модель архитектуры (Structurizr DSL).
 * Просмотр: `docker compose up -d c4` → http://localhost:8081 (structurizr/structurizr local)
 * Уровни: System Context → Containers → Components (API, SPA, БД) → Dynamic (ключевые сценарии) → Deployment.
 * Элементы с тегом "Planned" — целевая архитектура, в прототипе отсутствуют (пунктир, полупрозрачные).
 */
workspace "EXPIM" "Внутренняя система управленческой аналитики: товарный учёт, FIFO-себестоимость, P&L по товарам и маркетплейсам." {

    !adrs adrs
    !docs docs

    model {
        # ───────────────────────────── People ─────────────────────────────
        owner = person "Собственник" "Утром за несколько минут видит: сколько заработали, какие товары прибыльны, где расходы, сколько денег в остатках, из чего сложилась цифра."
        manager = person "Менеджер / операционист" "Вносит поступления и продажи, запускает синхронизацию с маркетплейсами, сверяет данные."

        # ───────────────────────── External systems ───────────────────────
        ozon = softwareSystem "Ozon Seller API" "Операции, финансовые транзакции, отчёт о реализации, возвраты, остатки FBO." "External"
        wb = softwareSystem "Wildberries API" "Statistics / Analytics API: продажи, отчёт о реализации (reportDetailByPeriod), возвраты." "External"
        accounting = softwareSystem "1С / банк" "Платёжные поручения поставщикам, выписка — сверка кэш-флоу и себестоимости партий." "External,Planned"
        aiAgents = softwareSystem "ИИ-ассистенты и агенты" "Утренний дайджест, ответы «почему упала маржа товара A?» — через тот же публичный API (read-only)." "Planned"

        # ───────────────────────────── EXPIM ──────────────────────────────
        expim = softwareSystem "EXPIM" "Единые данные о закупках, продажах и расходах; FIFO-себестоимость; управленческая аналитика." {

            # ======================= SPA (browser) =======================
            spa = container "Web SPA" "Дашборд собственника: KPI с drill-down, отчёты по товарам/площадкам, операции, формы ввода." "React 18, TypeScript strict, TanStack Query, Recharts, react-router" "WebBrowser" {
                group "pages — экраны (1 маршрут = 1 страница)" {
                    appShell = component "App shell" "main.tsx, App.tsx: QueryClientProvider, BrowserRouter, маршруты /, /sales, /stock, /purchases; хуки шапки → AppLayout пропсами." "React"
                    pDashboard = component "DashboardPage" "KPI (KpiGrid), drill-down Drawer «из чего сложилось» (?kpi=…), ReportTable по товарам и площадкам, MatrixTable, ExpensesChart, ProfitChart." "React page"
                    pSales = component "SalesPage" "SalesTable с итогами периода, SaleDetail в Drawer (?sale=ID): формула прибыли, FIFO-партии, расходы; SaleForm в Modal; удаление." "React page"
                    pPurchases = component "PurchasesPage" "DataTable поступлений с остатком партии, PurchaseForm в Modal, удаление (409 LOT_ALREADY_ALLOCATED)." "React page"
                    pStock = component "StockPage" "Деньги в остатках на конец периода, товары → партии в Drawer." "React page"
                }
                group "hooks — данные экрана" {
                    hQueries = component "Query hooks" "useData → useSummary, useReport, useSales, useSale, usePurchases, useStock, useProducts, useMarketplaces → { data, loading, error, requestId, refetch }. queryKeys: период — часть ключа." "TanStack Query"
                    hMutations = component "Mutation hooks" "useWrite → useCreateSale, useCreatePurchase, useDeleteSale, useDeletePurchase, useSync, useResetDemo → { mutate, pending, error, fieldErrors }. onSuccess инвалидирует всю аналитику → автопересчёт. useToast." "TanStack Query"
                    hPeriod = component "usePeriod / URL state" "Период, вкладка, открытая сущность — в URL (?from=&to=)." "react-router"
                }
                group "api — клиент (без React)" {
                    apiClient = component "API client" "fetch + AbortSignal, префикс /api/v1, разбор {error:{code,message,details}} → ApiError(status, code, requestId)." "TypeScript"
                    apiDomain = component "Доменные модули API" "analytics, sales, purchases, stock, catalog, integrations, demo — типы *Out/*Request рядом с запросом." "TypeScript"
                }
                group "components / lib" {
                    uiKit = component "Shared components" "AppLayout, KpiGrid/KpiTile, DataTable (сортировка), SalesTable, SaleDetail, ReportTable, MatrixTable, Expenses/ProfitChart, SaleForm, PurchaseForm, Drawer, Modal, ToastStack, PeriodFilter, ErrorBox, EmptyState, Skeleton. Только пропсы." "React, Recharts, CSS Modules + tokens"
                    lib = component "lib" "format (₽, %, ДД.ММ.ГГГГ), period presets, messages (ErrorCode → текст). Чистые функции." "TypeScript"
                }
            }

            # ======================= nginx =======================
            web = container "Web server" "Раздаёт собранный SPA, reverse proxy /api/* → api (один origin, без CORS), gzip, immutable-кэш ассетов, X-Request-ID." "nginx 1.27" "Proxy"

            # ======================= API =======================
            api = container "API" "REST /api/v1: операции, FIFO-пересчёт, P&L, интеграции. OpenAPI на /docs, /health, /ready." "Python 3.12, FastAPI, SQLAlchemy 2, psycopg 3" {

                group "api — тонкий HTTP" {
                    rAnalytics = component "Analytics router" "GET /summary, /report?group=product|marketplace|product_marketplace" "FastAPI APIRouter"
                    rSales = component "Sales router" "GET /sales, /sales/{id}; POST /sales; DELETE /sales/{id}" "FastAPI APIRouter"
                    rInventory = component "Inventory router" "GET /purchases, /stock; POST /purchases; DELETE /purchases/{id}" "FastAPI APIRouter"
                    rCatalog = component "Catalog router" "GET /products, /marketplaces" "FastAPI APIRouter"
                    rIntegrations = component "Integrations router" "POST /integrations/{ozon|wb}/sync" "FastAPI APIRouter"
                    rDemo = component "Demo router" "POST /demo/reset" "FastAPI APIRouter"
                    httpEdge = component "Middleware & error handlers" "request_id (ContextVar) → JSON-логи и X-Request-ID; BusinessError/ValidationError → {error:{code,message,details}}; 500 без stack trace." "Starlette middleware"
                    deps = component "Composition root (deps.py)" "Единственное место сборки DI: Settings → DatabaseConnector → Session на запрос → адаптеры → бизнес → сервис." "FastAPI Depends"
                    uow = component "Transaction / Unit of Work" "Одна пишущая операция = одна транзакция; pg_advisory_xact_lock(FIFO_REBUILD_LOCK_ID) сериализует FIFO-replay; чтения не блокируются." "SQLAlchemy Session.begin()"
                }

                group "services — оркестрация" {
                    sAnalytics = component "AnalyticsService" "Summary и P&L-отчёт за период." "Python class, @handle_business_errors"
                    sSales = component "SalesService" "Создание/удаление продажи с расходами, деталь продажи." "Python class, @handle_business_errors"
                    sInventory = component "InventoryService" "Поступления, остатки, удаление партии." "Python class, @handle_business_errors"
                    sCatalog = component "CatalogService" "Товары, площадки, внешние ID." "Python class"
                    sIntegrations = component "IntegrationsService" "Синхронизация площадки: идемпотентный импорт." "Python class, @handle_business_errors"
                    sDemo = component "DemoService" "Сброс и первичный сев демо-данных." "Python class"
                }

                group "business — правила домена (без HTTP и SQL)" {
                    bFifo = component "FifoEngine" "Чистый детерминированный replay: партии и продажи по (date, id); продажа сверх остатка или раньше прихода партии → InsufficientStockError." "Python, dataclasses"
                    bInventory = component "Inventory" "Пересборка fifo_allocations, остатки на дату, запрет удаления списанной партии (409)." "Python class"
                    bSales = component "Sales" "Валидация продажи, привязка расходов (комиссия, логистика, реклама), деталь «из чего сложилась цифра»." "Python class"
                    bAnalytics = component "Analytics" "P&L: выручка − себестоимость FIFO − расходы = прибыль; маржа (round half up, None при выручке 0)." "Python class"
                    bCatalog = component "Catalog" "Существование товара, маппинг marketplace code → id, external_id → product." "Python class"
                    bIntegrations = component "Integrations" "Нормализация операций МП, upsert по (marketplace, external_id), версия raw-payload по хешу." "Python class"
                    bDemo = component "Demo" "Демо-набор из тестового задания." "Python class"
                }

                group "adapters — доступ к данным (ABC + Sql*)" {
                    aAnalytics = component "SqlAnalyticsAdapter" "Выполняет sql/report.sql: CTE costs/fees агрегируются отдельно (без размножения строк), фильтр периода, группировка." "SQLAlchemy text()"
                    aSales = component "SqlSalesAdapter" "sales, expenses; FIFO-сплиты продажи." "SQLAlchemy ORM"
                    aInventory = component "SqlInventoryAdapter" "purchases, fifo_allocations; остатки партий на дату." "SQLAlchemy ORM + SQL"
                    aCatalog = component "SqlCatalogAdapter" "products, marketplaces, product_marketplace_ids." "SQLAlchemy ORM"
                    aIntegrations = component "SqlIntegrationsAdapter" "raw_api_events + upsert фактов: INSERT … ON CONFLICT." "SQLAlchemy, postgresql.insert"
                    aDemo = component "SqlDemoAdapter" "TRUNCATE фактов RESTART IDENTITY, загрузка демо-набора." "SQLAlchemy"
                }

                group "connectors — чистый IO" {
                    cDb = component "DatabaseConnector" "Пул соединений (pool_pre_ping), Session на запрос, statement_timeout 30 с; драйверные ошибки → DatabaseError." "SQLAlchemy Engine, psycopg 3"
                    cMarketplace = component "MarketplaceApiConnector" "ABC fetch_operations(code). Сейчас реализация FileMockMarketplaceConnector (мок-ответы API через JsonFileConnector); на проде — Ozon/WB HTTP-клиенты: httpx, таймауты, retry с backoff, rate-limit." "ABC + FileMockMarketplaceConnector"
                    cFiles = component "JsonFileConnector" "Чтение демо-набора demo_seed.json." "Python pathlib/json"
                }

                core = component "core" "Settings (EXPIM_*), иерархия исключений по слоям, enums, money (копейки ↔ рубли), Loggable, JSON-логи. Доступен всем слоям." "pydantic-settings"
            }

            migrator = container "DB migrations" "Версионированная схема: 0001 catalog … 0006 integrations; data-миграция справочника площадок; downgrade у каждой. Запускается перед стартом API." "Alembic" "Job"

            worker = container "Sync worker / scheduler" "Периодическая загрузка операций Ozon/WB окном «последние N дней» с перекрытием; журнал sync_runs; сверка полноты; событие data_changed → инкрементальный FIFO и витрины." "Python, ARQ/Celery или Airflow" "Planned"
            cache = container "Cache" "Кэш отчётов по ключу период+фильтры, инвалидация по data_changed." "Redis" "Planned,Database"

            # ======================= PostgreSQL =======================
            db = container "Database" "Факты, справочники, производные данные (FIFO), сырой слой интеграций. Деньги — BIGINT копейки, даты — DATE." "PostgreSQL 16" "Database" {
                group "Справочники" {
                    tProducts = component "products" "Внутренний SKU — единая идентичность товара." "PostgreSQL table" "Table"
                    tMarketplaces = component "marketplaces" "ozon, wb (data-миграция 0002)." "PostgreSQL table" "Table"
                    tProductIds = component "product_marketplace_ids" "PK (marketplace_id, external_id) → product_id: разные ID одного товара на площадках." "PostgreSQL table" "Table"
                }
                group "Факты (источник истины)" {
                    tPurchases = component "purchases" "Поступления = FIFO-партии: qty, unit_cost (коп.), date. CHECK qty > 0." "PostgreSQL table" "Table"
                    tSales = component "sales" "Продажи: площадка, товар, qty, unit_price; UNIQUE (marketplace_id, external_id) — идемпотентный импорт." "PostgreSQL table" "Table"
                    tReturns = component "returns" "Возвраты по продаже." "PostgreSQL table" "Table"
                    tExpenses = component "expenses" "Расходы: commission/logistics/ads/storage/other; sale_id NULL = расход периода." "PostgreSQL table" "Table"
                }
                group "Производные (пересчитываемые)" {
                    tAlloc = component "fifo_allocations" "sale_id ← purchase_id, qty, unit_cost: «из какой партии списан товар». Полностью пересобирается из фактов." "PostgreSQL table" "Table"
                }
                group "Интеграции" {
                    tRaw = component "raw_api_events" "Append-only сырые ответы API, JSONB; UNIQUE (marketplace, endpoint, external_id, payload_hash) — изменённый payload = новая версия." "PostgreSQL table" "Table"
                }
            }
        }

        # ───────────────────────────── Relationships ─────────────────────────────
        # People → SPA (through the browser, served by nginx)
        owner -> web "Открывает дашборд" "HTTPS"
        manager -> web "Открывает систему" "HTTPS"
        owner -> pDashboard "Смотрит KPI и детализацию"
        owner -> pStock "Смотрит деньги в остатках"
        manager -> pSales "Вносит продажи"
        manager -> pPurchases "Вносит поступления"
        web -> spa "Отдаёт статику SPA (index.html, /assets/*)" "HTTPS"

        # SPA internals
        appShell -> pDashboard "Маршрут /"
        appShell -> pSales "Маршрут /sales"
        appShell -> pPurchases "Маршрут /purchases"
        appShell -> pStock "Маршрут /stock"
        appShell -> hMutations "Sync, сброс демо"
        appShell -> hPeriod "Период в шапке"
        appShell -> uiKit "AppLayout"
        pDashboard -> hQueries "Данные экрана"
        pDashboard -> hPeriod "Период из URL"
        pDashboard -> uiKit "Рендер"
        pSales -> hQueries "Список и деталь продажи"
        pSales -> hMutations "Создать / удалить продажу"
        pSales -> uiKit "Рендер"
        pPurchases -> hQueries "Список поступлений"
        pPurchases -> hMutations "Создать / удалить поступление"
        pStock -> hQueries "Остатки"
        hQueries -> apiDomain "Вызывает, передаёт AbortSignal"
        hMutations -> apiDomain "Вызывает; onSuccess → invalidate аналитики"
        hQueries -> lib "messages: ErrorCode → текст"
        uiKit -> lib "Форматирование ₽, %, дат"
        apiDomain -> apiClient "Запрос с типами *Out/*Request"
        apiClient -> web "JSON /api/v1/*" "HTTPS, fetch"

        # nginx → API routers
        web -> httpEdge "Проксирует /api/*, X-Request-ID" "HTTP"
        httpEdge -> rAnalytics "Маршрутизация"
        httpEdge -> rSales "Маршрутизация"
        httpEdge -> rInventory "Маршрутизация"
        httpEdge -> rCatalog "Маршрутизация"
        httpEdge -> rIntegrations "Маршрутизация"
        httpEdge -> rDemo "Маршрутизация"

        # routers → services (1 ручка = 1 сервис), DI
        rAnalytics -> sAnalytics "Вызывает"
        rSales -> sSales "Вызывает"
        rInventory -> sInventory "Вызывает"
        rCatalog -> sCatalog "Вызывает"
        rIntegrations -> sIntegrations "Вызывает"
        rDemo -> sDemo "Вызывает"
        deps -> uow "Создаёт на запрос"
        deps -> cDb "Берёт Session из пула"

        # services → business + transactions
        sAnalytics -> bAnalytics "Использует"
        sSales -> bSales "Использует"
        sInventory -> bInventory "Использует"
        sCatalog -> bCatalog "Использует"
        sIntegrations -> bIntegrations "Использует"
        sDemo -> bDemo "Использует"
        sSales -> uow "Пишущая транзакция + advisory lock"
        sInventory -> uow "Пишущая транзакция + advisory lock"
        sIntegrations -> uow "Пишущая транзакция + advisory lock"
        sDemo -> uow "Пишущая транзакция"
        uow -> cDb "BEGIN / pg_advisory_xact_lock / COMMIT | ROLLBACK"

        # business internals
        bSales -> bCatalog "Проверка товара и площадки"
        bSales -> bInventory "rebuild() после записи"
        bSales -> bAnalytics "Цифры продажи для детали"
        bIntegrations -> bInventory "rebuild() после импорта"
        bDemo -> bInventory "rebuild() после сева"
        bInventory -> bFifo "allocate(purchases, sales)"

        # business → adapters (через ABC)
        bAnalytics -> aAnalytics "AnalyticsAdapter"
        bSales -> aSales "SalesAdapter"
        bInventory -> aInventory "InventoryAdapter"
        bCatalog -> aCatalog "CatalogAdapter"
        bIntegrations -> aIntegrations "IntegrationsAdapter"
        bDemo -> aDemo "DemoAdapter"

        # adapters → connectors
        aAnalytics -> cDb "SQL"
        aSales -> cDb "ORM"
        aInventory -> cDb "ORM + SQL"
        aCatalog -> cDb "ORM"
        aIntegrations -> cDb "INSERT … ON CONFLICT"
        aDemo -> cDb "TRUNCATE + INSERT"
        aIntegrations -> cMarketplace "fetch_operations(code)"
        aDemo -> cFiles "demo_seed.json"
        cMarketplace -> cFiles "FileMockMarketplaceConnector читает app/mock_api/{ozon,wb}.json"

        # connectors → external world
        cDb -> db "Читает и пишет" "psycopg 3, TCP 5432"
        cMarketplace -> ozon "На проде: операции и финансы" "HTTPS/JSON" "Planned"
        cMarketplace -> wb "На проде: продажи и отчёт о реализации" "HTTPS/JSON" "Planned"

        # DB connector → tables (logical data access)
        cDb -> tProducts "SQL"
        cDb -> tMarketplaces "SQL"
        cDb -> tProductIds "SQL"
        cDb -> tPurchases "SQL"
        cDb -> tSales "SQL"
        cDb -> tReturns "SQL"
        cDb -> tExpenses "SQL"
        cDb -> tAlloc "SQL"
        cDb -> tRaw "SQL"

        # FK between tables
        tProductIds -> tProducts "FK product_id"
        tProductIds -> tMarketplaces "FK marketplace_id"
        tPurchases -> tProducts "FK product_id"
        tSales -> tProducts "FK product_id"
        tSales -> tMarketplaces "FK marketplace_id"
        tReturns -> tSales "FK sale_id, ON DELETE CASCADE"
        tExpenses -> tSales "FK sale_id (NULL = расход периода)"
        tExpenses -> tMarketplaces "FK marketplace_id"
        tAlloc -> tSales "FK sale_id, CASCADE"
        tAlloc -> tPurchases "FK purchase_id, CASCADE"
        tRaw -> tMarketplaces "FK marketplace_id"

        # Migrations
        migrator -> db "alembic upgrade head" "psycopg 3"

        # Planned target architecture
        worker -> ozon "Забирает операции окном N дней с перекрытием" "HTTPS/JSON" "Planned"
        worker -> wb "Забирает операции окном N дней с перекрытием" "HTTPS/JSON" "Planned"
        worker -> db "Raw-слой, upsert фактов, sync_runs, инкрементальный FIFO" "psycopg 3" "Planned"
        cDb -> cache "Кэш отчётов (read-through)" "RESP" "Planned"
        aiAgents -> web "Read-only запросы к /api/v1" "HTTPS" "Planned"
        accounting -> worker "Выписки и платежи поставщикам" "API / файлы" "Planned"
        manager -> rIntegrations "Запускает синхронизацию вручную (кнопка в UI)"

        # ───────────────────────────── Deployment ─────────────────────────────
        deploymentEnvironment "Local" {
            deploymentNode "Браузер пользователя" "" "Chrome / Safari / Firefox" {
                containerInstance spa
            }
            deploymentNode "Docker host" "" "Docker Engine + Compose v2 (project: expim)" {
                deploymentNode "web" "Порт 8080 → 80" "nginx:1.27-alpine, multi-stage build (node:22 → nginx)" {
                    containerInstance web
                }
                deploymentNode "api" "Порт 8000; CMD: alembic upgrade head && uvicorn" "python:3.12-slim + uv, non-root" {
                    containerInstance migrator
                    containerInstance api
                }
                deploymentNode "db" "Порт 5432; volume pg-data; healthcheck pg_isready" "postgres:16-alpine" {
                    containerInstance db
                }
                deploymentNode "c4" "Порт 8081 — эта документация" "structurizr/structurizr (local)" {
                    infrastructureNode "Structurizr" "Рендер C4-модели из docs/c4/workspace.dsl, ADR и docs." "Java"
                }
            }
        }

        deploymentEnvironment "Production (target)" {
            deploymentNode "Браузер / мобильный" "" "" {
                containerInstance spa
            }
            deploymentNode "Cloud" "" "Yandex Cloud / Selectel" {
                lb = infrastructureNode "Load balancer + TLS" "HTTPS, WAF, rate limiting." "L7 LB"
                deploymentNode "Kubernetes" "" "k8s, rolling / blue-green, HPA" {
                    deploymentNode "web pods" "" "nginx" "" 2 {
                        prodWeb = containerInstance web
                    }
                    deploymentNode "api pods" "" "uvicorn workers" "" 3 {
                        containerInstance api
                    }
                    deploymentNode "migrations job" "Перед rollout, expand → migrate → contract" "k8s Job" {
                        containerInstance migrator
                    }
                    deploymentNode "worker pods" "" "ARQ / Celery" "" 2 {
                        containerInstance worker
                    }
                }
                deploymentNode "Managed Redis" "" "Redis 7" {
                    containerInstance cache
                }
                deploymentNode "Managed PostgreSQL" "Primary + read replica для отчётов; PITR, ежедневные снапшоты, проверка восстановления" "PostgreSQL 16" {
                    deploymentNode "primary" "" "" {
                        containerInstance db
                    }
                    deploymentNode "read replica" "" "" {
                        containerInstance db
                    }
                }
                observability = infrastructureNode "Observability" "JSON-логи с request_id, метрики (latency, error rate, sync freshness), трейсинг OpenTelemetry, алерты." "Grafana / Loki / Prometheus / Tempo"
            }
            lb -> prodWeb "Проксирует" "HTTPS"
        }
    }

    views {
        systemLandscape "Landscape" "Ландшафт: EXPIM среди людей и внешних систем (включая целевые)." {
            include *
            autolayout lr
        }

        systemContext expim "Context" "C4 L1 — System Context: кто пользуется EXPIM и с какими системами он интегрируется." {
            include *
            autolayout lr
        }

        container expim "Containers" "C4 L2 — Containers: сервисы, их технологии и протоколы. Пунктир — целевая архитектура." {
            include *
            autolayout lr 250 150
        }

        container expim "Containers-Prototype" "C4 L2 — только то, что реально работает в прототипе (docker compose)." {
            include *
            exclude "element.tag==Planned"
            exclude "relationship.tag==Planned"
            autolayout lr 250 150
        }

        component api "API-Components" "C4 L3 — API: слои api → services → business → adapters → connectors (жёсткие границы, проверяются tests/test_layers.py)." {
            include *
            exclude "relationship.tag==Planned"
            exclude cache ozon wb
            autolayout lr 120 60
        }

        component api "API-Write-Path" "C4 L3 — путь записи: продажа/поступление → транзакция с advisory lock → FIFO-replay." {
            include web httpEdge rSales rInventory sSales sInventory uow deps bSales bInventory bCatalog bFifo aSales aInventory aCatalog cDb db
            autolayout lr 120 60
        }

        component api "API-Integrations" "C4 L3 — интеграции: идемпотентный импорт операций маркетплейсов." {
            include manager web httpEdge rIntegrations sIntegrations uow bIntegrations bInventory bFifo aIntegrations aInventory cMarketplace cDb db ozon wb
            autolayout lr 120 60
        }

        component spa "SPA-Components" "C4 L3 — Web SPA: pages → hooks → api client (страж слоёв src/layers.test.ts)." {
            include *
            autolayout tb 150 80
        }

        component db "DB-Schema" "C4 L3 — схема PostgreSQL: справочники, факты, производные данные, сырой слой. Полный DDL — docs/schema.sql." {
            include *
            autolayout tb 150 80
        }

        dynamic api "Create-Sale" "Сценарий: менеджер добавляет продажу → атомарная запись + FIFO-пересчёт → дашборд пересчитан." {
            manager -> spa "Заполняет форму «Продажа»: товар, площадка, дата, qty, цена, комиссия/логистика/реклама"
            spa -> web "POST /api/v1/sales"
            web -> httpEdge "Проксирует; middleware ставит request_id"
            httpEdge -> rSales "Валидация SaleRequest (Pydantic) → 422 VALIDATION_ERROR с details[] при ошибке"
            rSales -> sSales "sell(order)"
            sSales -> uow "BEGIN + pg_advisory_xact_lock: параллельные записи встают в очередь"
            sSales -> bSales "sell(order)"
            bSales -> bCatalog "Товар существует? площадка → id"
            bSales -> aSales "INSERT sale + expenses (копейки)"
            bSales -> bInventory "rebuild()"
            bInventory -> bFifo "allocate(все партии, все продажи) — детерминированный replay"
            bInventory -> aInventory "DELETE + INSERT fifo_allocations"
            uow -> cDb "COMMIT | при InsufficientStockError — ROLLBACK, 422 INSUFFICIENT_STOCK"
            cDb -> db "Транзакция"
            spa -> web "TanStack Query invalidate → GET /summary, /report, /stock заново"
            autolayout lr
        }

        dynamic api "Sync-Marketplace" "Сценарий: синхронизация Ozon — повторный запуск не создаёт дублей." {
            manager -> rIntegrations "Кнопка «Синхронизировать Ozon» → POST /integrations/ozon/sync"
            rIntegrations -> sIntegrations "sync(ozon)"
            sIntegrations -> uow "Пишущая транзакция + advisory lock"
            sIntegrations -> bIntegrations "sync(ozon)"
            bIntegrations -> aIntegrations "Загрузить и сохранить операции"
            aIntegrations -> cMarketplace "fetch_operations(ozon) — сейчас мок JSON, на проде HTTP"
            aIntegrations -> cDb "raw_api_events: INSERT … ON CONFLICT DO NOTHING (хеш payload); sales/expenses: upsert по (marketplace_id, external_id)"
            bIntegrations -> bInventory "rebuild() — изменённые задним числом данные пересчитаны"
            uow -> cDb "COMMIT → {received, inserted, updated, skipped}"
            autolayout lr
        }

        dynamic api "Open-Dashboard" "Сценарий: собственник открывает дашборд утром." {
            owner -> spa "Открывает http://…/?from=2026-12-01&to=2026-12-31"
            spa -> web "GET /summary, /report?group=product|marketplace|product_marketplace (параллельно)"
            web -> httpEdge "Проксирует"
            httpEdge -> rAnalytics "GET /summary?from&to"
            rAnalytics -> sAnalytics "summary(period)"
            sAnalytics -> bAnalytics "P&L за период"
            bAnalytics -> aAnalytics "sql/report.sql (фильтр по дате продажи; FIFO — по всей истории)"
            aAnalytics -> cDb "Read-only транзакция, без блокировок"
            cDb -> db "SELECT … CTE costs, fees"
            autolayout lr
        }

        deployment expim "Local" "Deployment-Local" "Развёртывание прототипа: docker compose (db, api, web, c4)." {
            include *
            autolayout lr
        }

        deployment expim "Production (target)" "Deployment-Production" "Целевое продакшн-развёртывание." {
            include *
            autolayout lr
        }

        styles {
            element "Element" {
                fontSize 22
                strokeWidth 2
            }
            element "Person" {
                shape Person
                background #08427b
                color #ffffff
                stroke #052e56
            }
            element "Software System" {
                background #1168bd
                color #ffffff
                stroke #0b4884
            }
            element "External" {
                background #8a8a8a
                color #ffffff
                stroke #6b6b6b
            }
            element "Container" {
                background #438dd5
                color #ffffff
                stroke #2e6295
            }
            element "Component" {
                background #85bbf0
                color #000000
                stroke #5d82a8
            }
            element "WebBrowser" {
                shape WebBrowser
            }
            element "Proxy" {
                shape Hexagon
            }
            element "Database" {
                shape Cylinder
            }
            element "Job" {
                shape Pipe
            }
            element "Table" {
                shape Cylinder
                background #b7dcf5
            }
            element "Planned" {
                border dashed
                opacity 55
            }
            element "Infrastructure Node" {
                background #f5f5f5
                color #333333
                stroke #999999
            }
            element "Group" {
                color #2e6295
                strokeWidth 2
            }
            relationship "Relationship" {
                thickness 2
                fontSize 20
                color #555555
            }
            relationship "Planned" {
                style dashed
                color #999999
                opacity 60
            }
        }
    }

    configuration {
        scope softwaresystem
    }
}
