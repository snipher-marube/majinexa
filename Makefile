.PHONY: draft-speech-check login-limit-check alpine-recovery-check release-image-check deploy-check recovery-check docs-check pwa help setup db backend frontend dev stop-db docs
export BACKEND_PORT ?= 8000
FRONTEND_PORT ?= 5173
export PATH := $(CURDIR)/.tools/bin:$(PATH)

help:
	@echo "make draft-speech-check  Check bilingual draft announcements with Orca on Linux"
	@echo "make login-limit-check  Test the HTTPS login limit across two local Nginx workers"
	@echo "make release-image-check  Block release on high or critical database image findings"
	@echo "make deploy-check  Check production settings with injected environment variables"
	@echo "make docs      Serve the project handbook on port 8001"
	@echo "make docs-check  Build and verify handbook links and assets"
	@echo "make alpine-recovery-check  Rehearse a restore to the Alpine candidate"
	@echo "make recovery-check  Test synthetic backup, upgrade and rollback in disposable containers"
	@echo "make setup     Install locked dependencies"
	@echo "make backend   Start PostGIS, migrate and serve Django on port $(BACKEND_PORT)"
	@echo "make frontend  Serve Vite on port $(FRONTEND_PORT)"
	@echo "make dev       Run both applications"
	@echo "make pwa       Build and preview the offline shell on port 4178"
	@echo "make stop-db   Stop PostGIS without deleting data"

setup:
	uv sync --locked
	pnpm --dir frontend install --frozen-lockfile

db:
	docker compose up -d --wait db

backend: db
	uv run --locked backend/manage.py migrate
	uv run --locked backend/manage.py runserver 127.0.0.1:$(BACKEND_PORT)

frontend:
	pnpm --dir frontend dev --host 127.0.0.1 --port $(FRONTEND_PORT) --strictPort

dev:
	@bash scripts/dev.sh

stop-db:
	docker compose stop db

pwa:
	pnpm --dir frontend build
	pnpm --dir frontend preview --host 127.0.0.1 --port 4178 --strictPort

docs:
	uv run --locked mkdocs serve -a 127.0.0.1:8001

draft-speech-check:
	pnpm --dir frontend build
	uv run --locked scripts/check_draft_speech.py

docs-check:
	uv run --locked mkdocs build --strict
	uv run --locked scripts/check_handbook.py

recovery-check:
	uv run --locked python scripts/recovery.py

deploy-check:
	DJANGO_SETTINGS_MODULE=config.production uv run --locked backend/manage.py check --deploy --fail-level WARNING

release-image-check:
	bash scripts/review-image.sh --release

alpine-recovery-check:
	uv run --locked python scripts/recovery.py --alpine

login-limit-check:
	uv run --locked python scripts/check_login_limit.py
