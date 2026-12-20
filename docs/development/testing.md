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
