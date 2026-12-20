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

## First manager

Use a trusted Linux terminal under a named operator account. Verify the institution, the manager's identity and their authority through an independent channel. Check for existing institutions first. Run one provisioning operation at a time. For synthetic development only, an example is

```sh
uv run --env-file .env backend/manage.py provision_manager "Example Water" example-manager --verified
```

The flag records the operator's decision. It cannot verify a person's identity. Have the manager enter and confirm a private password at the hidden prompts. The command creates a new organization, ordinary Django account, manager membership and provisioning event together. It cannot add managers to existing organizations. Sign in using the same browser host as the web app. There is no public registration. Use Django changepassword from the trusted terminal for verified recovery.
