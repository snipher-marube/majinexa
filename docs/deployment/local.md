# Local services and configuration

Follow [first run](../development/setup.md#first-run) for a new checkout. Run `make help` from the repository root. Compose manages the database. The Django and Vite processes run on the host.

| Setting | Where it is read | Purpose |
| --- | --- | --- |
| DJANGO_SECRET_KEY | Django, root .env or process | Signing and draft key derivation. Preserve the original value. |
| POSTGRES_PASSWORD | Compose and Django | Password for the local majinexa database role |
| COMPOSE_FILE | Docker Compose | Fresh Linux setup selects `compose.yaml:compose.postgis36.yaml` and volume `data36`. Preserve existing settings until [migration rehearsal](../security/dependencies.md#existing-databases). |
| DB_HOST | Django | Defaults to 127.0.0.1 |
| DB_PORT | Compose and Django | Defaults to 5432. The first-run example chooses 55437. |
| BACKEND_PORT | Make and Vite | Django port and API proxy destination, default 8000 |
| FRONTEND_PORT | Make | Development web server, default 5173 |
| VITE_TILE_URL and VITE_TILE_ATTRIBUTION | Frontend build | Optional public tile provider configuration |

Django reads the root .env via python-decouple. Exported variables override the file. Frontend build values are visible to browsers. Keep secrets out of them.

## Restart safely

1. Check `docker compose ps`. A healthy database does not prove that application migrations have run.
2. Run `make backend` and `make frontend` in separate terminals, or use `make dev`. Confirm the [readiness response](http://127.0.0.1:5173/api/v1/ready/).
3. Use Ctrl+C to stop the servers. Run `make stop-db` when finished. This preserves the named volume.

Changing POSTGRES_PASSWORD in the file alone does not change the role password inside an initialized database. Reconcile credentials with the operator. Deleting the volume loses records.
