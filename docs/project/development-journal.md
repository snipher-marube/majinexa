# Development journal
## 2026-12-20 • Phases 0–1
Bootstrap a blank tree. See PROJECT_STATUS.md for acceptance gates. git status and git log confirmed no history. Docker info required elevated access. Use local pnpm and a workspace uv cache.

Generated accounts migrations with uv run --no-sync --env-file .env backend/manage.py makemigrations accounts. Database history unavailable during image download. Django check, spectacular --validate --fail-on-warn and docker compose config --quiet passed for initial probes. Added membership policy tests pending database access. Slow registry transfers are delaying full validation.

### 2026-12-20 • Foundation validation and Phase 2 start

Created root governance and tracking files, docs tree, mkdocs.yml, backend, frontend, compose.yaml, lockfiles, pytest.ini, mypy.ini and .github checks. Git 2.53, uv 0.13.14, Docker 29.10.2 and Compose 5.8.1 available. Bootstrapped local pnpm 10.34.10 under ignored .tools. Use .tools/bin/pnpm in this workspace. Local .env holds generated development secrets and DB_PORT=55437.

A tooling install displaced the local pnpm executable and its worker failed. Restored the executable via .tools/bin and installed from frontend/package.json with pnpm install --prefer-offline. Changed TypeScript 7 to 6.0.3 for ESLint peer compatibility. Corrected import ordering and set project Ruff rules for Django. MkDocs Material warns about future MkDocs 2 compatibility. Keep MkDocs below 2 pending review.

- docker compose up -d --wait completed after slow pulls. uv run --env-file .env backend/manage.py migrate applied accounts.0001 and 0002. makemigrations --check found no changes. The earlier connection warning cleared.
- uv run --env-file .env pytest -q passed 4 tests against PostGIS. Django test client returned ready on the migrated local database. An earlier temporary SQLite membership smoke test also passed.
- uv run ruff check backend, ruff format --check, mypy backend with .env and mkdocs build --strict passed.
- pnpm lint, pnpm exec vitest run src, pnpm build and CHROMIUM_PATH=/usr/bin/chromium pnpm exec playwright test passed. The browser used simulated readiness.
- Hosted CI, artifact generation, security scans and deployment remain unverified. Next agree the first manager verification process and identity authority. Continue with revocation, audit coverage and configurable administrative geography. No institutional contact occurred.

Suggested commit — feat: establish MajiNexa foundation and organization membership controls

### 2026-12-20 • Phase 1 CI repair
Goal — restore Foundation on main before phase work. Inspect gh run view and GitHub action tags, pin a resolvable release and require a successful hosted run including artifact upload. Run 50639598266 failed at job setup resolving Trivy 0.33.1.

Run 50639506536 confirmed the same failure on main. Updated .github/workflows/check.yml to the GitHub API verified commit for v0.36.0. YAML parsing and git diff --check passed. Pushed d0497c0 with approval. gh run watch 50639759071 showed all steps passed in 74 seconds including the CycloneDX and preview steps. Updated PROJECT_STATUS.md, TASKS.md, ROADMAP.md and CHANGELOG.md. Track the Node 20 action runtime warning separately. Older branch runs retain their original workflow until updated. No deployment. Suggested commit — docs: record successful Foundation verification.
