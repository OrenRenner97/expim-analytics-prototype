## Обзор

**EXPIM** — внутренняя система управленческой аналитики для продаж на Ozon и Wildberries: товарный учёт, себестоимость по FIFO, P&L по товарам и площадкам, детализация любой цифры до операций.

### Как читать эту модель

| Диаграмма | Что показывает |
|---|---|
| **Landscape / Context** (C4 L1) | Пользователи (собственник, менеджер) и внешние системы (Ozon, WB, 1С, ИИ-агенты) |
| **Containers** (C4 L2) | Сервисы: Web SPA, nginx, API, PostgreSQL, миграции; пунктиром — целевые (worker, Redis) |
| **Containers-Prototype** | Только то, что реально поднимается в `docker compose` |
| **API-Components** (C4 L3) | Слои `api → services → business → adapters → connectors` |
| **API-Write-Path / API-Integrations** | Срезы L3 под ключевые потоки |
| **SPA-Components** | Слои фронтенда `pages → hooks → api` |
| **DB-Schema** | Таблицы PostgreSQL, группы и внешние ключи |
| **Create-Sale / Sync-Marketplace / Open-Dashboard** | Dynamic-диаграммы сценариев шаг за шагом |
| **Deployment-Local / Deployment-Production** | Развёртывание прототипа и целевое продакшн-развёртывание |

Обозначения: пунктир и полупрозрачность — **Planned** (целевая архитектура, в прототипе отсутствует), серый — внешние системы.

### Ключевые архитектурные решения
Вкладка **Decisions**: модульный монолит + отдельный веб, деньги в копейках, FIFO как детерминированный replay, advisory lock, сырой слой и идемпотентный импорт, PostgreSQL + Alembic, жёсткие слои, React + TanStack Query.

### Связанные документы репозитория
`docs/ARCHITECTURE.md` (задание 1), `docs/CONTRACT.md` (REST API), `docs/DEVELOPMENT_STANDARDS.md` / `docs/FRONTEND_STANDARDS.md`, `docs/schema.sql` (DDL), `docs/ANSWERS.md` (задание 3).
