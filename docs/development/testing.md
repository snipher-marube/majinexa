# Testing

Use the commands below. Include database failure paths. For tenant features test foreign IDs on reads, writes and exports.

Run from repository root with the development database online.

```sh
uv run --env-file .env pytest
uv run --env-file .env mypy backend
uv run ruff check backend
uv run mkdocs build --strict
cd frontend
pnpm lint
pnpm exec vitest run src
pnpm build
pnpm exec playwright install chromium
pnpm exec playwright test
```

The browser test simulates readiness. Separately query /api/v1/ready/ against a live backend. CI packages static previews and a CycloneDX inventory. Deployment requires approval.

For the registry, run uv run pytest backend/registry. The browser register test uses a simulated service to exercise mobile data entry, status changes and Kiswahili. The backend suite checks real PostGIS storage, isolation, code uniqueness and transaction rollback. With the Unslop skill installed, run node ~/.codex/skills/unslop/scripts/detect-ui.mjs frontend/src and run its audit-render.mjs against the Vite URL. The default render check covers the signed-out page.

Build the production frontend with pnpm build, then run pnpm exec playwright test --config playwright.pwa.config.ts in frontend. Port 4178 must be free. The tests simulate account data, use an actual service worker and exercise offline reload, cache allowlisting, language storage and session loss. The regular suite covers unchanged operation keys after a failed request. PostGIS tests cover rollback and replay after revocation.
