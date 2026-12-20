# MajiNexa
Provisional offline-first water infrastructure project originating in Kenya. See [setup](docs/development/setup.md), [status](PROJECT_STATUS.md) and [roadmap](ROADMAP.md).

For local development follow [setup](docs/development/setup.md) to generate .env, then run `uv sync --locked`, `docker compose up -d --wait`, `uv run --env-file .env backend/manage.py migrate` and `uv run --env-file .env backend/manage.py runserver`. In frontend run `pnpm install --frozen-lockfile` and `pnpm dev`. See [testing](docs/development/testing.md). Apache 2.0. Development only.
