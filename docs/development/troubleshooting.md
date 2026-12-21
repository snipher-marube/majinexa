# Troubleshooting

If readiness fails, check docker compose ps and database credentials, then verify PostGIS_Version() in the configured database. Preserve volumes during diagnosis.

## Development servers

- If port 8000 is occupied by your Django server, run make frontend alone. Otherwise choose a free port using BACKEND_PORT.
- If Vite reports a command lock, use the existing Vite server or stop it in its terminal before restarting.
- If pnpm is missing, ensure pnpm 10.34.10 is on PATH or in .tools/bin. Run make setup to populate node_modules.
- If Docker access fails, verify docker compose ps works under your account. The frontend can start independently but sign-in requires Django.

## Sign-in rejected through Vite

Use http://127.0.0.1:5173 and refresh after proxy changes. The Vite /api proxy must preserve the browser Host header with changeOrigin set to false. An HTML 403 indicates a blocked request. A JSON 403 from the login view indicates invalid credentials. Keep CSRF checks enabled. Run TEST_DJANGO_PROXY=1 pnpm exec playwright test from frontend with a migrated local database and ports 8000 and 5173 free to exercise the real proxy.

## Find the missing action

| Symptom | Check | Recovery |
| --- | --- | --- |
| Register is empty | Confirm organization, page and filters | Clear the area and choose All areas. With no records, a manager can select a shortcut to register the first asset. |
| Shortcuts disabled | Several records are visible but none selected | Choose a record in the selector or expand its row |
| Only histories appear | Read the role beside the organization | Ask an authorized manager to review the grant |
| One breakdown appears | Look for Show all breakdowns | Clear the report link filter to return to the full history |
| A status change is rejected | Another person may have changed the record | Reopen the asset or review the latest incident note before retrying |
| Work order has no assignee | Check if the previous grant was revoked or replaced | A manager can open Assignment and select a current member |
| Drafts seem missing | Check account, organization, browser profile, protocol, host and port | Return to the original origin and review online. Do not clear site data. |
| Map is blank | Confirm WebGL availability and the selected region | Use the register and coordinate filter. The default map has no external tiles. |

## Configuration and tests

A missing DJANGO_SECRET_KEY or POSTGRES_PASSWORD prevents Django startup. Check the repository root .env and exported values without printing secrets. For an existing deployment recover the original values. Regenerating the Django key can strand unsent drafts.

If a browser test reports a port conflict, stop the relevant development process in its own terminal. If the PWA shows an older build, finish pending work and run `make pwa` again. A development origin and a preview origin have separate IndexedDB stores.

## Records disappeared after a database change

Stop entering new records. Compare the current Compose selection with the last working environment. From the repository root, run these read-only checks.

```sh
docker compose config --images db
docker compose ps
docker compose config --volumes
```

Check the project name, volume, database host and port. The original configuration uses `data`. The overlay uses `data36` with a different mount for PostgreSQL 18. A fresh database can pass readiness while containing no accounts. Preserve both volumes and ask the operator to check [migration history](../security/dependencies.md#existing-databases). Avoid resetting credentials, deleting volumes or initializing another manager while investigating.

## Documentation opens but the API fails

The [published handbook](../deployment/read-the-docs.md) is static. Its interactive API links target the reader's local server. Start the application, use the same hostname throughout and follow [your first request](../interoperability/first-request.md). A schema download requires an active session. A successful handbook build does not exercise the database.
