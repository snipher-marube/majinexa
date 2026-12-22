# Testing and CI

Start at the repository root after [setup](setup.md). Use a local development database with permission to create a disposable test database. Never point these commands at a shared operational database.

## Backend and documentation

```sh
make db
uv sync --locked
uv run ruff check backend
uv run ruff format --check backend
uv run mypy backend
uv run backend/manage.py makemigrations --check
uv run backend/manage.py migrate
uv run backend/manage.py check
uv run backend/manage.py spectacular --validate --fail-on-warn --file /tmp/majinexa-schema.yml
uv run pytest
make docs-check
```

For a focused run use `uv run pytest backend/registry` or `uv run pytest backend/accounts`. Tests exercise PostGIS geometry, role checks, rollback and replay. Review a migration before applying it to existing data.

## Web client

Use pnpm on PATH. If installed only under .tools/bin, first run `export PATH="$PWD/.tools/bin:$PATH"` from the repository root. Stop your local servers or use a separate test environment. Playwright starts its own listeners on 5173, 8000 and 4178.

```sh
cd frontend
pnpm install --frozen-lockfile
pnpm lint
pnpm exec prettier --check src
pnpm exec vitest run src
pnpm build
pnpm exec playwright install chromium
TEST_DJANGO_PROXY=1 pnpm exec playwright test
pnpm exec playwright test --config playwright.pwa.config.ts
```

On Linux, run the optional [Orca draft speech check](accessibility.md#check-draft-announcements-with-orca) separately. It uses the same production preview port as the PWA suite.

For an available system browser, set CHROMIUM_PATH to its executable instead of downloading Chromium. The proxy test needs the migrated database. Most register scenarios simulate responses. The PWA suite uses a built app and real service worker with synthetic account data. Rebuild after changing the client.

## Compare API revisions

Run the schema command above in the configured base checkout and save the output as `/tmp/majinexa-base.yml`. Repeat in the candidate checkout using `/tmp/majinexa-candidate.yml`. Record each revision with `git rev-parse HEAD`.

```sh
diff -u /tmp/majinexa-base.yml /tmp/majinexa-candidate.yml
uv run pytest -q backend/registry/test_assets.py -k 'idempotent_operations or changes_and_conflict or changes_page or institutional_report or register_exports or assignment_history or repair_timeline'
```

An exit code of 1 from diff means the files differ. Classify each difference with the [v1 review guide](../interoperability/api-policy.md#classify-a-proposed-change). These targeted tests cover selected behaviors outside the schema. Add cases for the specific change and run the full suite before release.

## Database recovery

Run `make recovery-check` on Linux with local Docker access. The [rehearsal](../deployment/backup-recovery.md) starts disposable clusters independent of the application database. Check the CI log for both PostgreSQL versions and the damaged archive test.

## What to verify manually

Follow the [field exercise](../guide/field-guide.md) with a synthetic manager. Repeat with a viewer and confirm creation controls are absent. Switch languages, use keyboard navigation and check at mobile width. On a separate test profile, disconnect after saving a field draft. Reconnect, confirm the same organization and send once. Record browser, version and scope with the result.

The Foundation workflow checks pushes and pull requests. It bundles frontend/dist, site and a CycloneDX inventory as the preview artifact. This is a build artifact. See the [dependency and image review](../security/dependencies.md) for audit coverage and remaining release risks.
