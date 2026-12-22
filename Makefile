.PHONY: up down logs db install migrate api web test test-backend test-frontend lint typecheck check schema

## --- Docker: whole stack (db + api + web) ---
up:             ## Build and start everything: http://localhost:8080 (UI), :8000/docs (API)
	docker compose up --build -d
down:
	docker compose down
logs:
	docker compose logs -f api web

## --- Local development ---
db:             ## Start only Postgres in Docker
	docker compose up -d db
install:        ## Install backend and frontend dependencies
	cd backend && uv sync
	cd frontend && npm ci
migrate: db     ## Apply migrations to local Postgres
	cd backend && uv run alembic upgrade head
api: migrate    ## Backend with reload on :8000
	cd backend && uv run uvicorn app.main:app --reload --port 8000
web:            ## Frontend dev server on :5173 (proxies /api to :8000)
	cd frontend && npm run dev

## --- Quality gates (same as CI) ---
test-backend: db
	cd backend && uv run pytest -q
test-frontend:
	cd frontend && npm test
test: test-backend test-frontend
lint:
	cd backend && uv run ruff check app tests && uv run black --check app tests
	cd frontend && npm run lint
typecheck:
	cd backend && uv run mypy app
	cd frontend && npm run typecheck
check: lint typecheck test

schema:         ## Regenerate docs/schema.sql (PostgreSQL DDL) from migrations
	{ echo "-- GENERATED from Alembic migrations (PostgreSQL): make schema. Do not edit by hand."; \
	  cd backend && EXPIM_DATABASE_URL=postgresql+psycopg://x@localhost/x uv run alembic upgrade head --sql 2>/dev/null; } > docs/schema.sql
