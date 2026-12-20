# MajiNexa web client

From the repository root, run `make frontend` and open http://127.0.0.1:5173. If Django is already running on port 8000, sign-in and service checks will use it. Otherwise run `make backend` in a second terminal. To start both from scratch use `make dev`.

With pnpm on PATH you can also run `pnpm install --frozen-lockfile` and `pnpm dev` inside frontend. See [setup](../docs/development/setup.md) and [testing](../docs/development/testing.md).
