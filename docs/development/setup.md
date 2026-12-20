# Local setup

Use uv with Python 3.14, GDAL and GEOS shared libraries, Docker Compose, Node 26 and pnpm 10.34.10. From a fresh checkout with no existing .env, generate local secrets once in a POSIX shell.

```sh
umask 077
printf 'DJANGO_SECRET_KEY=%s\nPOSTGRES_PASSWORD=%s\nDB_PORT=55437\n' "$(openssl rand -hex 48)" "$(openssl rand -hex 24)" > .env
uv sync --locked
docker compose up -d --wait
uv run --env-file .env backend/manage.py migrate
uv run --env-file .env backend/manage.py runserver
```

In another terminal run the client.

```sh
cd frontend
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:5173. For docs run uv run mkdocs serve -a 127.0.0.1:8001 at the repository root.
