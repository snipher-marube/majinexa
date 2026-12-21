# Local setup

Use Linux with GNU Make, Bash 4.3+, setsid, OpenSSL, uv, Python 3.14 managed by uv, GDAL and GEOS shared libraries, Docker Compose, Node.js 26 and pnpm 10.34.10. Run commands from the repository root. Make prefers a local .tools/bin/pnpm when present. Fresh clones need pnpm on PATH.

## First run

Fresh Linux setups use PostgreSQL 18 with PostGIS 3.7 on a separate `data36` volume. Existing PostGIS 3.5 users should preserve their original environment and volume. Changing `COMPOSE_FILE` selects a different database and does not transfer records. Review the [database migration precautions](../security/dependencies.md#existing-databases) first.

Generate secrets only on a new checkout. Keep the original .env for an existing database volume.

```sh
if [ ! -e .env ]; then
  (umask 077
   printf 'DJANGO_SECRET_KEY=%s\nPOSTGRES_PASSWORD=%s\nDB_PORT=55437\nCOMPOSE_FILE=compose.yaml:compose.postgis36.yaml\n' "$(openssl rand -hex 48)" "$(openssl rand -hex 24)" > .env)
fi
make setup
make dev
```

Open http://127.0.0.1:5173. After signing in, expand **API documentation** below **Members** for [Swagger UI, ReDoc and schema downloads](../interoperability/api.md#interactive-documentation). Vite forwards /api/ to Django. Wait for migrations to finish, then check http://127.0.0.1:5173/api/v1/ready/ for a ready response. If the page loads first, select Check again.

## Confirm the installation

| Check | Expected result | If it fails |
| --- | --- | --- |
| `docker compose config --images db` | The pinned image for your selected configuration | Check `COMPOSE_FILE` and whether Compose supports the `!override` tag |
| `docker compose ps` | The database becomes healthy after startup | Check Docker access and the selected host port |
| `uv run backend/manage.py showmigrations accounts registry` | Applied migrations show `[X]` | Check startup output and the target database before migrating |
| [Browser readiness](http://127.0.0.1:5173/api/v1/ready/) | JSON reports `ready` | Compare the [direct and proxied checks](../deployment/operations.md) |

The filename `compose.postgis36.yaml` and volume name `data36` are historical. The current overlay selects PostgreSQL 18 with PostGIS 3.7. A volume created under a previous major version needs a [separate recovery rehearsal](../deployment/backup-recovery.md). Preserve it and its original configuration.

## Daily development

Use `make dev` or run `make backend` and `make frontend` in separate terminals. The backend starts the Compose database and applies migrations each time. Ctrl+C stops the selected servers. With make dev, either process exiting also stops the other. Run `make stop-db` to stop the database while preserving data. Rerun make setup after dependency lockfile changes.

For alternate ports run `make dev BACKEND_PORT=8010 FRONTEND_PORT=5183`. Open http://127.0.0.1:5183. For separate terminals supply the same BACKEND_PORT to both commands. For documentation run `make docs` and open [the local handbook](http://127.0.0.1:8001). See [publishing](../deployment/read-the-docs.md) for the isolated build.

## First manager

Use a trusted Linux terminal under a named operator account. Verify the institution, the manager's identity and their authority through an independent channel. Check for existing institutions first. Run one provisioning operation at a time. For synthetic development only, an example is

```sh
uv run backend/manage.py provision_manager "Example Water" example-manager --verified
```

The flag records the operator's decision. It cannot verify a person's identity. Have the manager enter and confirm a private password at the hidden prompts. The command creates a new organization, ordinary Django account, manager membership and provisioning event together. It cannot add managers to existing organizations. Sign in using the same browser host as the web app. There is no public registration. Use the verified recovery procedure below.

## Running from backend

After uv sync and database startup, activate the project virtual environment. From backend run `python manage.py runserver`. Django uses python-decouple to read the repository root .env automatically without modifying the process environment. Exported values take precedence. Keep .env out of Git and preserve existing secrets when updating a checkout.

## Manage existing accounts

Sign in as a manager and select an organization. Ask the intended recipient to share the account ID shown after sign-in through a verified channel. Confirm their identity and check the organization before granting access. The default role is viewer. Managers may also grant management rights. Use the roster to change or revoke another person's access. Revocation affects that organization only. The account remains usable elsewhere. No global account directory is exposed.

## Account recovery

Only a trusted operator with local terminal access should perform recovery. Independently verify the account owner, account UUID and institutional authority before proceeding. The verification flag records an operator decision. It does not perform identity proofing.

From the repository root, substitute the verified UUID and run

```sh
uv run backend/manage.py recover_account ACCOUNT_UUID --verified
```

Have the owner enter a new password twice at the hidden prompts. Avoid passing secrets on the command line or recording them in support tickets. Recovery applies to active non-staff, non-superuser accounts with usable local passwords. It affects all organizations linked to that account and preserves membership roles. Prior sessions lose access on their next authenticated request. Ask the owner to sign in again and check Account activity. Escalate identity disputes to the institution before any change.

## Map background

Run make setup after dependency changes. The map uses MapLibre GL JS 5 and loads on demand. It starts with coordinates and a distance scale. No outside tile service is contacted by default.

For an approved OSM-compatible raster source, set VITE_TILE_URL to a 256-pixel XYZ template such as https://tiles.example.org/{z}/{x}/{y}. Set VITE_TILE_ATTRIBUTION to the source's required credit. Configure these public build values in frontend/.env.local or the frontend build environment. Restart Vite or rebuild after changes. Never include private tokens. Use trusted attribution content only. Check licensing and location disclosure before enabling a provider. The example host is illustrative.

Web Mercator markers cover latitudes within ±85.05112878 degrees. Other points are accessible from the register. Nearby markers can overlap. Zoom or select rows to inspect individual records.
