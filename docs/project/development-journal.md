# Development journal

### 2026-12-21 • PostgreSQL 18 CI startup repair

Objective — fix the Foundation job's database startup failure after the CI overlay moved to PostgreSQL 18/PostGIS 3.7.

Changed `compose.yaml` to retain the PostgreSQL 17/PostGIS 3.5 image for existing data volumes. Updated `compose.postgis36.yaml` to replace the inherited volume list and mount the isolated volume at `/var/lib/postgresql`, as required by PostgreSQL 18's version-specific data directory. Updated setup and dependency-review guidance to distinguish the fresh overlay from existing volumes.

An isolated local startup reproduced the failure: Compose combined the base `/var/lib/postgresql/data` mount with the overlay's parent mount, and the PostgreSQL 18 entrypoint exited because it found an unused nested mount. After the override fix, `docker compose config --quiet` passed for both configurations and an isolated PostgreSQL 18/PostGIS 3.7 container became healthy. Removed the temporary validation project and volumes. `git diff --check` passed. The strict documentation build could not run because `uv` is unavailable in this environment; the existing Foundation workflow runs both database startup and `mkdocs build --strict` on pull requests.

Existing PostgreSQL 17 data has not been migrated. Hosted verification on the repaired head remains outstanding.

Suggested commit — fix: use PostgreSQL 18-compatible Compose volume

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

### 2026-12-20 • Phase 2 institutional access
Plan — serialize membership changes per organization, preserve grant history, add audited revocation and scoped administrative units. Require denial for stale users and foreign parents, atomic rollback on audit failure, and PostGIS, schema and documentation checks. Keep onboarding gated on identity choice.

Changed backend/accounts models, services, API, tests and migrations 0003–0004, config settings and routes, architecture and API docs, roadmap, status, backlog and changelog. No new packages. Enabled Django sessions with eight-hour expiry and browser-close policy. The sandbox blocked the initial migration history check. Reran with database access and applied migrations successfully. uv run --env-file .env backend/manage.py makemigrations --check found no drift. pytest -q passed seven cases on PostGIS including CSRF and revocation. mypy passed. No external account provisioning. Next confirm identity policy and implement session lifecycle.

Suggested commit — feat: scope administrative geography and audit membership revocation

Ruff check and format, spectacular --validate --fail-on-warn, mkdocs build --strict and git diff --check passed.

### 2026-12-20 • Phase 2 session and audit review
Verified merge of PR #8 at 8f39941. Implement provider-independent current-session inspection, CSRF-protected logout and manager-only membership history. Require no cached data, no foreign audit disclosure, immediate denial after revocation and session invalidation. Avoid returning personal contact details. Test on PostGIS and validate OpenAPI.

User selected local Django accounts, operator verification and no registration. Updated accounts sessions, API, models, tests, command and migration 0005, Django settings, React Session and App, browser tests, setup, API, data and threat docs and project tracking. No new libraries. Migration applied locally and makemigrations --check clean. Moved NUM_PROXIES into the REST configuration literal to resolve mypy inference. Stubbed the language test session request after a proxy connection warning. uv run --env-file .env pytest -q passed 10 tests. Ruff, mypy, spectacular --validate --fail-on-warn, mkdocs build --strict, pnpm lint, build, Vitest and two mocked Chromium tests passed. Process-local throttling and operator attribution require production review. Next implement existing-organization membership administration.

Suggested commit — feat: provision verified managers and support local sessions and audit review

### 2026-12-20 • Phase 2 development startup
Reproduced DJANGO_SECRET_KEY KeyError with uv run --no-sync backend/manage.py check. Load the root .env by absolute path, preserve exported values, test direct startup and verify readiness without exposing secrets.

Added python-dotenv via uv add, updated pyproject.toml and uv.lock, backend/config/settings.py, backend/test_settings.py, README, setup and tracking files. uv run --locked pytest -q passed 11 tests. Activated the project environment and ran python manage.py runserver on temporary loopback port 18453 from backend. Readiness returned HTTP 200 and the test server stopped. Existing .env unchanged. Keep real deployments on injected secrets. Suggested commit — fix: load root environment for Django management commands.

### 2026-12-20 • Phase 2 configuration
Replace python-dotenv with python-decouple. Require root-only file lookup, exported value precedence, environment-only operation and direct backend startup.

Updated settings.py, test_settings.py, pyproject.toml, uv.lock, setup and tracking files. uv add python-decouple and uv remove python-dotenv succeeded. Explicit Config repositories prevent parent directory discovery. uv run --locked pytest -q passed all 11 tests, mypy and Django checks passed, direct runserver returned ready on temporary port 18453. No configuration changes needed. Suggested commit — fix: read Django settings with python-decouple.

### 2026-12-20 • Local development commands
Add separate and combined Make targets, preserve .env and existing data, verify Vite proxy readiness and shutdown, and document prerequisites and troubleshooting. pnpm is available in .tools/bin only on this checkout.

Updated Makefile, scripts/dev.sh, frontend/vite.config.ts, READMEs, setup, troubleshooting and tracking files. make dev started both targets and curl through port 5173 returned ready. A port collision stopped the companion process. Added a second termination signal for the Django reloader after Ctrl+C left a process alive. An existing Vite lock prompted isolated testing with BACKEND_PORT=8010 and FRONTEND_PORT=5183. Proxy readiness and shutdown passed. Linux Bash and setsid required. Suggested commit — feat: simplify local development with Make targets.

### 2026-12-20 • Phase 2 membership administration
PR #9 merged. Add manager-only roster, grant, role changes and revocation for existing accounts by UUID, with no global directory. Test cross-tenant denial, CSRF, audit rollback, protection against self-removal and bilingual browser controls. Use existing grant and revoke events for atomic role replacement.

Changed backend/accounts API, members, services and tests, frontend Session, Memberships and browser tests, setup, domain and API guides, status, backlog, roadmap and changelog. No new dependencies or migrations. Use existing account UUIDs and default to viewer. Role replacement rolls back on failure. uv run pytest -q passed 13 cases on PostGIS. Ruff, mypy, spectacular --validate --fail-on-warn, pnpm lint, build and Vitest passed. Three mocked Playwright tests passed on isolated port 5196 to avoid interfering with development. Remaining risks include shared-device access and unvalidated institutional authority. Next review audit coverage and confirm policy with owners.

Suggested commit — feat: manage organization memberships with audited role changes

### 2026-12-20 • Demo login investigation
Reproduce real browser login via Vite with both local accounts, verify cookies and role boundaries, and add regression coverage without storing passwords. Push completed work and open PRs per standing instruction.

Reproduced HTML 403 for both roles. Explicit changeOrigin false in frontend/vite.config.ts restored login through port 5173 with manager controls restricted to managers. Updated Session errors, Playwright config and browser coverage, workflow, troubleshooting and tracking docs. Documented standing PR authorization in AGENTS.md and PROJECT_PLAN.md. First proxy test reached Django but Chromium discarded the response body. Assert the JSON content type and displayed error to distinguish HTML CSRF rejection. ESLint, build and Vitest passed. Suggested commit — fix: preserve browser host for Django session authentication.

All four Chromium checks passed on isolated ports with TEST_DJANGO_PROXY=1. Strict MkDocs passed.

### 2026-12-20 • Phase 2 account recovery and audit
PR #10 merged at 832502f. Add local operator-verified password recovery and private account events. Require validation, rollback on audit failure, invalidation of prior sessions and access limited to the account owner. Test with synthetic users only. Do not infer institutional policy approval.

Added accounts model, migration 0006, session API events, owner-only history, recover_account command, backend tests, React activity panel and Playwright coverage. Updated setup, data architecture, API, threat model and project tracking. No new dependencies. Initial sandbox migration generation warned about database access. Rechecked with local PostGIS access. uv run backend/manage.py migrate applied 0006 and makemigrations --check found no drift. uv run pytest -q passed 18 tests including rollback and two-session invalidation. Ruff, mypy, OpenAPI validation, pnpm lint, build, Vitest and five Playwright tests passed. Activity rendering used mock events. Proxy check used Django. Next confirm recovery authority and audit retention with institutional owners. No existing passwords changed.

Suggested commit — feat: add audited account recovery and private session history

### 2026-12-20 • Phase 3 registry and UI
PR #11 merged. Build a provisional classification, organization-scoped PostGIS points with unique codes, named owners and operators, and audited operational status changes. Managers write, viewers read. Verify isolation, coordinate bounds, history, bilingual UI and mobile layout. Unslop dashboard baseline score 7, K3 in four components. Two render contrast warnings at 1280/768/420 require recheck. No registry data assumed. Institutional validation remains pending.

Implemented backend/registry, registry.0001, routes, frontend Register and Survey, app and session styles, design contracts, ADR 0002, API docs, testing notes and tracking files. Installed SalvatoreCampagnese/unslop-skill revision d16fe29e08bd285d611f7a40138e36bdbe809b68 outside the repository. No new application dependencies. Owner chose the navy field register with water-blue controls and survey contours. Unslop source score fell from 7 to 0 and signed-out render findings from two contrast warnings to zero at 1280, 768 and 420 pixels. Inspected desktop and mobile screenshots. Moved status to the footer and member controls beneath assets. The signed-in register passed the mobile overflow test.

Initial migration generation lacked sandbox database access. With access, uv run backend/manage.py migrate succeeded and makemigrations --check found no drift. All 25 pytest cases passed. OpenAPI validation, mypy, Ruff, ESLint, build and Vitest passed. An ambiguous Wanachama assertion matched the new refresh label too. Targeting the exact heading resolved it. All six Chromium checks passed. Live demo manager and viewer sessions confirmed role-specific controls without inserting demo assets. Status history is online only. Next address accessible maps and spatial queries. Institutional vocabulary, coordinate disclosure and recovery policy are unvalidated.

Suggested commit — feat: add the bilingual water asset register and survey sign-in

### 2026-12-20 • Phase 4 spatial register
PR #12 merged. Add organization-scoped bounding boxes and a lazy MapLibre view linked to the paginated register. Require no external requests by default, explicit tile configuration, accessible list, validated geographic bounds and browser checks. Retain the approved survey palette and row hierarchy.

Added registry/spatial.py and API tests, frontend AssetMap, register controls, styles, map tests, pnpm lockfile, setup, privacy, API and tracking documentation. MapLibre GL JS 5.24.2 uses the existing point index via the Django collection API. DRF needs an OpenAPI annotation on get for this generic view. Checked the generated bbox parameter. Corrected a clipped attribution button after screenshot inspection. The map bundle triggers a Vite size warning at 1.03 MB minified, about 275 KB gzip. It loads only on request. No external tiles configured or tested.

uv run pytest passed 26 cases. mypy, Ruff, spectacular --validate --fail-on-warn, pnpm lint, build, Vitest and nine Chromium checks passed. Mock assets exercised MapLibre at 420, 768 and 1280 pixels, marker focus, coordinate-only filtering and WebGL fallback. Unslop dashboard source score stayed at zero. Next implement administrative boundaries with provenance and scoped exchange.
Suggested commit — feat: map registered assets and filter by geographic bounds

### 2026-12-20 • Phase 4 boundary exchange
PR #13 merged. Link validated GeoJSON polygon collections to administrative units by organization and code. Require provenance, atomic import, read isolation, manager-controlled writes and export, inclusive asset filtering and map/list parity. Measure offline feasibility without downloading map tiles.

Added registry.0002, boundary APIs, scoped unit and bbox queries, Boundaries and AssetMap integration, bilingual controls, browser and database tests, synthetic example, API and architecture guides, tile_budget.py and tracking updates. No new dependencies. Initial migration generation could not check database history in the sandbox. Applied and checked migrations with local access. uv run pytest passed 32 cases. Ruff, mypy, OpenAPI, ESLint, build, Vitest and strict MkDocs passed. The optional map chunk still triggers a Vite size warning. The first browser download assertion accepted a 404 document. Replaced direct navigation with checked GeoJSON fetching and verified the downloaded bytes as parsed JSON. All ten browser tests passed using simulated boundary data. Unslop source score remained zero.

The tile estimator counted 510 tiles through zoom 15 and 7,281 through zoom 17 for the example rectangle. No field measurement or tile download occurred. Geometry access is available to all members. Only managers see download and import controls. Next start the Phase 5 application shell and verify privacy when offline.
Suggested commit — feat: exchange administrative boundaries and filter assets by unit

### 2026-12-20 • Phase 5 offline shell
PR #15 merged. Add a production PWA with allowlisted static precaching and a bilingual offline screen. Validate offline reload, language preference, session revalidation, sign-out and cache isolation in Chromium. Exclude API data, private records and map resources.

### 2026-12-20 • Phase 5 retry-safe registry writes
Add optional operation UUIDs on registration and status changes before building a persistent queue. Require atomic receipts, matching retries returning the original response, rejection of key reuse with a different request and fresh manager authorization on every attempt. Avoid persisting asset payloads on the device in this milestone.

Implemented frontend production manifest, local icons, vite-plugin-pwa 2.0.0, Dexie 4.4.7, offline view, device preference, make pwa and CI browser checks. Deduplicated icon entries in the Workbox allowlist. The existing optional map chunk still produces a bundle warning and is excluded from the eight-file precache. Added registry receipt model, migration, API and frontend retry support plus tests. Updated setup, architecture, API and tracking files. Migration generation initially lacked database visibility. Reran migration checks against local PostGIS and applied registry.0003 successfully.

33 pytest cases, Ruff, mypy, OpenAPI validation, ESLint, Vitest, build, 10 regular Chromium checks and two PWA checks passed. Browser fixtures simulate account data. Operating system installation was not exercised. Live drafts are not durable. Next address account-scoped offline storage and agree receipt retention before pilot.

Suggested commit — feat: add an offline shell and retry-safe registry writes

### 2026-12-20 • Phase 5 field drafts
PR #16 merged. Reuse the asset form, Dexie and transactional receipts. Explicitly enter capture mode online, allow encrypted offline saves, require current manager access to review and send, retain failed submissions with stable UUIDs, and check isolation after sign-out, account changes and revocation. No background submissions or offline browsing of records.

Added the manager-only key endpoint, owner check, Dexie version 2, field mode, shared asset fields and registration review UI. Updated backend and production browser tests, README, architecture, threat model, API and tracking files. No new dependency or server migration. The first UI refactor had a JSX syntax error in nested fields, fixed before verification. uv run pytest passed 34 cases. Ruff, mypy, schema checks, frontend build, lint and Vitest passed. Three production PWA tests and ten regular Chromium tests passed including tamper isolation, reload, account changes, revoked key access and failed upload retry. Browser tests use simulated responses. Existing large lazy map bundle warning remains. Review secret rotation and storage eviction before deployment. Next handle incremental synchronization and conflicts.
Suggested commit — feat: collect encrypted asset drafts offline and retry reviewed submissions

### 2026-12-20 • Phase 5 register synchronization
Plan after PR #17 — page organization changes by committed event ID under existing serialized writes. Verify isolation and resume, reject stale status writes without breaking receipt replay, and require explicit review in the bilingual register.

Updated registry API and asset tests, Register, AssetFields and register browser test, synchronization and API docs and planning files. No new dependencies, model or configuration changes. Status PATCH clients must now copy updated_at into expected_updated_at. Existing receipt replay runs before the revision check. Ruff flagged calls in test defaults, resolved with local variables. Port 5173 was busy so Playwright ran on 5273 with Django on 8093. uv run pytest passed 36 tests. Ruff, mypy, spectacular, pnpm lint, Prettier, Vitest, build and Playwright passed (10 regular and 3 PWA tests, simulated register API). Existing lazy map bundle warning remains. Browser feed consumption awaits storage policy review. Next add bounded retries for reviewed uploads.

Suggested commit — feat: page register changes and reject stale status edits

### 2026-12-20 • Phase 5 reviewed upload retries
Plan after PR #18 — retry only a reviewed POST with the same UUID and body. Verify bounded delays, cancellation, permanent failures and draft retention after exhaustion. Keep retry policy local to this queue.

Added sendDraft and its Vitest suite, updated DraftQueue, the production draft browser test, README, synchronization notes and project trackers. No dependency, API or schema changes. pnpm build, lint, tsc, Vitest (9) and production Playwright (3) passed. Simulated connection loss exhausted three attempts, reload preserved the UUID, 403 stopped immediately and a subsequent retry succeeded. Existing lazy map size warning remains. Cancellation cannot undo a committed request. Next validate draft integrity and recovery.

Suggested commit — feat: retry reviewed draft uploads with bounded backoff

### 2026-12-20 • Phase 5 draft integrity and recovery
Plan after PR #19 — validate registration fields before encryption and after authenticated decryption, isolate unreadable rows without deletion, and verify recovery with fresh manager authorization after a temporary key mismatch. Preserve existing valid drafts.

Added draftFields and tests, updated AssetFields, drafts, DraftQueue, production draft browser checks, offline architecture, README and planning records. No new dependency or storage migration. Previously a decoded JSON object was trusted. Both write and review now validate the registration shape. pnpm build, tsc, lint, Vitest (26 tests) and production Playwright (3 tests) passed. Simulated wrong-key recovery restored only the valid record. Existing lazy map bundle warning remains. Permanent key loss and browser eviction remain unrecoverable. Next address device storage limits and offline safeguards.

Suggested commit — feat: validate offline registrations and recheck unreadable drafts

### 2026-12-20 • Phase 5 field storage safeguards
Plan after PR #20 — enforce a provisional 100-row limit per user and organization in the save transaction, show pending counts, preserve input on storage failure, and close decrypted review on tab hide. Verify quota recovery, scope isolation and fresh review access.

Updated drafts, DraftQueue, production browser tests, README, offline architecture, threat model and project trackers. No new dependencies or migrations. The competing tab initially retained a stale count. Updated the counter on limit errors while preserving dirty fields. pnpm build, lint, Prettier, Vitest (26) and production Playwright (4) passed. Browser tests simulated API access, quota denial, page hiding, and two concurrent saves at 99 rows. Existing lazy map size warning remains. The cap is provisional and browser eviction and retention policy still need review. Next implement Phase 6 field inspections.

Suggested commit — feat: limit pending field drafts and close hidden reviews

### 2026-12-20 • Phase 6 field inspections
Plan after PR #21 — add append-only condition observations to an asset, scoped reads and manager-only writes, receipt replay and bilingual history. Verify isolation, chronology, validation and unchanged operational status. Condition labels are provisional.

Added Inspection and registry migration 0004, list and create API, backend coverage, Inspections component, register integration, styles, browser test, README, domain and API notes and project tracking. Reused authorization and write receipts. Converted the validated observation timestamp to ISO text for receipt comparison. No new dependencies. Applied the additive migration locally. uv run pytest passed 37 cases. Django check, migration drift, Ruff, mypy, spectacular, pnpm build, lint, Prettier, Vitest (26) and Playwright (10) passed. Register requests in Chromium used simulated responses. Existing lazy map size warning remains. Observation labels and roles need field validation. Offline inspection capture and incident reporting remain outside this change. Next add breakdown reporting and incident categories.

Suggested commit — feat: record field inspections and asset condition history

### 2026-12-20 • Phase 6 breakdown reports
Plan after PR #22 — separate categorized incidents from inspection history, reuse scoped access and transactional replay, verify manager and viewer permissions, bilingual reporting, retry safety and unchanged operating status.

Added Incident and migration 0005, shared observation API and AssetReports form, register styles and browser checks, registry tests, domain and API notes, README and trackers. Applied the additive migration locally. No new dependencies. The first browser run matched both timestamps. Scoped the selector to inspections and reran all 10 Chromium checks successfully with simulated register responses. uv run pytest passed 38 tests. Django check, migration drift, OpenAPI, Ruff, mypy, pnpm build, lint, Prettier and 26 Vitest tests passed. Existing lazy map size warning remains. Categories need field review. Next add incident status history and review evidence requirements.

Suggested commit — feat: report categorized asset breakdowns

### 2026-12-20 • Phase 6 incident status tracking
Plan after PR #23 — default existing reports to reported, record manager transitions with required notes and timestamps, support reopening, protect against stale revisions and duplicate requests, verify scoped reads and bilingual history. Asset status stays independent.

Added registry migration 0006, incident revision and update model, incident_updates API and routes, registry and browser tests, AssetReports timeline and styling, OpenAPI settings, guides and tracking files. Applied the migration locally. No new dependencies. Fixed a mixed-type test fixture for mypy and resolved spectacular enum collisions by naming the three status choice sets. uv run pytest passed 39 cases including transactional rollback. Django checks, migration drift, schema validation, Ruff, mypy, pnpm build, lint, Prettier, 26 Vitest and 10 Chromium tests passed. Browser register responses were simulated. Existing large lazy map warning remains. Workflow labels and reopening rules need field review. Next assess evidence types, privacy and retention.

Suggested commit — feat: track incident status and resolution history

### 2026-12-20 • Phase 6 supporting evidence
Plan after PR #24 — accept optional flow and pressure readings with fixed units and an operator record code when creating inspections or incidents. Keep permissions and receipt behavior, avoid file storage, verify validation, scoped reads, old requests and bilingual rendering.

Added registry migration 0007, shared evidence fields and validation in models and API, registry tests, AssetReports and Chromium coverage, README, API and domain notes, threat model and project trackers. No new dependencies or file store. Converted decimals to canonical strings for receipt fingerprints. Applied migration locally. uv run pytest passed 41 cases. Django check, migration drift, OpenAPI, Ruff, mypy, frontend build, lint, Prettier, 26 Vitest and 10 Chromium checks passed. Browser report responses were simulated. Existing lazy map size warning remains. Storage bounds and evidence retention need institutional review. Next implement Phase 7 work orders.

Suggested commit — feat: record optional measurements and references on asset reports

### 2026-12-20 • Phase 7 work orders
Plan after PR #25 — managers create asset work orders with optional same-asset incident links. Members read paginated history. Test scope, replay, input validation, bilingual display and unchanged asset and incident states.

Added registry WorkOrder, migration 0008, API and tests. Added Maintenance and shared useReportPost, updated Register, AssetReports and the mobile browser test, guides and trackers. No new dependency. Used the existing organization lock and receipt flow. Applied the migration locally. uv run pytest passed 42 cases. Django check, drift, OpenAPI, Ruff, mypy, pnpm build, lint, Prettier, 26 Vitest and 10 Chromium tests passed. The browser simulated API responses and verified the report link resets between orders. Existing lazy map size warning remains. Priority labels are provisional. Next add maintenance assignment.

Suggested commit — feat: create asset work orders with optional breakdown links

### 2026-12-21 • Phase 6 and 7 manager navigation
PR #26 merged. Local database has one organization and zero assets with all registry migrations applied. Plan — visible register shortcuts, first-registration continuation, current-page asset selection, and a scoped link from each work order to its source report and status history. Verify English, Kiswahili, empty state and viewer permissions with no local data changes.

Changed Register, Maintenance, AssetReports, styles, registry API, browser and Django tests, guides and trackers. No migration or dependency. The map tests initially matched the new picker and row. Scoped them to the register button. uv run pytest passed 42 cases, Chromium passed 11, Vitest passed 26. OpenAPI, lint, mypy, TypeScript, formatting and build passed. A separate temporary Chromium test used a Django live server with a test-only static URL and isolated PostGIS database. Confirmed real manager login, first registration, breakdown, linked work order, source report and inspection navigation. Existing development data and login were untouched. The picker follows the current register page. Next add assignment.

Suggested commit — fix: connect register activities and work orders to source reports

PR #27 CI exposed the same duplicate asset label in the production offline test. Updated only the two online visibility selectors in frontend/pwa/offline.spec.ts. Offline and sign-out assertions still check all occurrences. All four production Playwright checks passed locally.

### 2026-12-21 • Project documentation review
PR #27 merged. Plan — organize documentation by reader, walk through an empty register in English and Kiswahili, reconcile status with implemented behavior, and distinguish pilot plans from verified results. Check strict builds, internal links, commands and API coverage. Preserve historical entries and avoid changing application behavior.

Updated the README, contributor guide, status, roadmap, backlog, Makefile, MkDocs navigation and handbook across field use, engineering, API, architecture, operations and evaluation. Reopened unsupported pilot and assessment claims in the backlog. Added .readthedocs.yaml, requirements-docs.txt and a publishing guide at the owner’s request. No application migration or runtime change.

Validated the configuration against the official Read the Docs v2 JSON schema. The first isolated dependency download hit a network restriction. The authorized retry succeeded. Built with uv run mkdocs build --strict and a separate documentation-only environment under a simulated /en/latest/ prefix. Verified 46 pages, internal links, anchors, synthetic boundary data, search, Kiswahili navigation, the home diagram and phone widths. make docs returned HTTP 200. Material displayed a lifecycle notice. Review the theme before its support window closes. The expected public project address returned 404 during preparation. Confirm the project slug and first hosted build after merge. Maintenance assignment remains the next product task.

Suggested commit — docs: publish a role-based handbook and configure Read the Docs

### 2026-12-21 • Phase 7 maintenance assignment
PR #28 merged. Plan — managers can assign active local grants, reassign and clear with a reason. Keep manager-only history, show members whether an order is theirs, preserve role permissions and clear current links on grant removal. Verify isolation, rollback, stale revision handling, replay and bilingual controls.

Added registry migration 0009, assignment model and endpoint, work order summary, active roster filtering, Assignment controls and manager/viewer tests. Updated guides, API, architecture, privacy and project trackers. Applied migration locally. No dependencies added. uv run pytest passed 43 tests, including rollback, replay, revocation and isolation. Django checks, migration drift, OpenAPI, Ruff, mypy, pnpm build, lint, formatting, 26 Vitest and 11 Chromium checks passed. A separate live Django and Chromium test assigned a linked order to a synthetic manager and confirmed history. The existing map bundle warning remains. Active-member eligibility is provisional. Grant removal clears the link through membership deletion. No notifications or acceptance workflow. Next implement repair tracking.

Suggested commit — feat: assign work orders to active organization members

### 2026-12-21 • Phase 7 repair tracking
PR #29 merged. Plan — manager-recorded work order repair steps and notes, member-readable history, preserve prior revisions on reopening. Verify order and organization scope, rollback, duplicate replay, stale writes and unchanged incident and asset state. Use the existing timeline interaction in both languages.

Implemented registry migration 0010, repair API and history model, shared incident and repair controls, bilingual guides, schema naming and tests. No new dependencies. Passed 44 backend tests, 26 frontend tests, 11 Chromium tests and a live manager flow through assignment and repair completion. Ruff, mypy, OpenAPI, lint, formatting and production build passed. Used separate test ports to avoid existing servers. The map chunk warning remains. Member-visible notes require care with personal data. Completion leaves service verification separate. Next address operational accountability.

Suggested commit — feat: track repair progress and work order history

### 2026-12-21 • Phase 7 operational accountability

PR #30 merged. Plan to connect reports back to existing orders for both roles, show recorder and assignment revision only to managers, and exercise navigation in a browser. Preserve scope and distinguish recorded work from verified restoration.

Added incident filtering in registry/api.py, restricted repair metadata in repairs.py, role tests, report navigation, numbered assignment entries and bilingual guides. No migration or dependency changes. The recorder identifies the submitting account. Automatic grant removal does not advance the manual revision. Independent service confirmation remains open.

Passed 44 backend tests, 26 unit tests, 11 Chromium tests and a separate live Django manager round trip. Ran the browser suites sequentially after a Vite lock collision. Corrected serializer typing and checked optional schema fields. Ruff, mypy, schema validation, formatting, lint and build passed. Next define infrastructure functionality indicators.

Suggested commit — feat: connect breakdowns to work orders and trace repair updates

### 2026-12-21 • Pre-dashboard usability review

PR #31 merged. Keep Phase 8 on hold. Plan to reduce register navigation height, clarify expandable records and return focus after long histories. Check desktop and phone layouts in both languages. Preserve permissions and the field register palette.

Updated Register.tsx, shared styles and map.spec.ts, plus bilingual guides and synthetic preview images. Combined map controls, added row indicators and a return button that preserves open forms. Fixed a wrapped organization label in desktop preview. No application dependencies or schema changes. UI UX Pro Max informed touch spacing. Unslop scored 11 before and 7 after. Remaining per-file focus warnings use shared CSS. Sign-in render audit clean. Chromium checked English and Kiswahili at 320, 420, 768 and 1280 pixels. Passed 12 browser tests, 26 unit tests, formatting, lint and build. Existing map bundle warning remains. Physical devices still need field review. Phase 8 awaits approval.

Suggested commit — improve field register navigation and mobile readability

### 2026-12-21 • Phase 8 functionality indicators

PR #32 merged. Plan to show current service status counts and shares across all pages within the selected organization and geographic filters. Include unknowns, preserve viewer access and connect each status to the register and map. Verify isolation, pagination and bilingual navigation.

Added RegisterPage aggregation and status validation in registry/api.py, PostGIS tests, bilingual Register controls and styles, map navigation tests and handbook links. Updated synthetic manager screenshots. No new dependencies or migration. All 45 backend tests and 13 browser tests passed, including filtered totals and links to work orders. Schema, typing, lint and screenshots checked. Changed narrow shortcut sizing after seeing split labels. The register adds one grouped query per page. Indicators reflect recorded service state only. Next implement incident reporting.

Suggested commit — feat: link functionality indicators to the asset register and map

### 2026-12-21 • Phase 8 incident reporting

PR #34 merged. Plan to count current report states across geographic and service filters, link states to distinct assets and matching reports, and preserve work order navigation. Test duplicates, permissions, empty results, updates and bilingual layouts.

Added incident counts and filters in registry/api.py, PostGIS coverage, register and map links, filtered AssetReports, automatic refresh after writes, English and Kiswahili guides, API examples and previews. No migration or dependency changes. Reports count individually across all dates, while register rows remain distinct. One extra grouped query per register request. Date ranges and performance reporting remain future work.

Passed 46 backend tests, 26 frontend unit tests, 14 browser tests and a separate live manager workflow through linked work. A browser test caught ambiguous Kiswahili reset labels. Clarified wording and stacked narrow controls. Verified schema, typing, lint, build and 46 documentation pages with no broken internal links. Next define maintenance performance.

Suggested commit — feat: connect incident counts to breakdowns and linked work

### 2026-12-21 • Phase 8 maintenance performance

PR #35 merged. Plan to show current order states, completion share and mean elapsed time to latest completion. Exclude reopened work from completed metrics. Link each state to distinct assets and matching orders. Verify incident links, access, geographic scope and bilingual navigation.

Implemented repair state filtering, grouped counts and mean completion seconds in registry/api.py. Added PostGIS tests, MaintenanceSummary, bilingual register and order links, updated guide previews and API definitions. No new dependency or migration. Provisional metrics cover all dates and include waiting time. Separate grouped counts and mean add up to two register queries. Reopened orders leave the average until completed again.

Passed 47 backend tests, schema validation, mypy, 26 unit tests, 15 Chromium tests and a live Django flow to a completed repair. Corrected an ambiguous selector and an expected percentage that overlooked the second order. Reran live checks from the repository root. Checked both languages from 320 to 1280 pixels. Next implement geographic summaries.

Suggested commit — feat: connect maintenance performance to matching work orders

### 2026-12-21 • Phase 8 geographic summaries

PR #36 merged. Compare service states for imported administrative boundaries, including empty areas, edges and overlaps. Connect area rows to the register and map. Confirm organizational isolation, bounded queries and bilingual navigation.

Added per-boundary service counts in registry/boundaries.py using correlated PostGIS aggregates. Linked Register and Boundaries to full area views with keyboard focus, refresh and bilingual controls. Added viewer and manager coverage, field guides and a synthetic comparison image. No migration or new dependency. Overlaps count independently and large boundary workloads still need field profiling.

Passed 48 backend tests including a fixed query-count check, 26 frontend unit tests and 16 Chromium tests. Verified schema, mypy, lint, formatting, build and strict docs with no broken internal links. Checked synthetic layouts at 320 through 1280 pixels. Institutional reporting is next.

Suggested commit — feat: compare service status across administrative boundaries

### 2026-12-21 • Phase 8 institutional reporting

PR #37 merged. Plan an on-demand member report for UTC recording dates, scoped to the organization or selected administrative unit. Print only the aggregate report. Check inclusive dates, repeated transitions, permissions, bilingual controls and navigation. Machine-readable exports remain a separate task.

Added registry/reporting.py, the report route, tests, InstitutionalReport dialog, print styles, role and API references, bilingual instructions and a synthetic PDF. No migration or dependency changes. UTC recording dates and distinct transitions are provisional reporting choices. Copies saved or printed by members require local handling controls.

Passed 49 backend tests, 26 frontend tests, 17 browser tests, schema and type checks, lint, build and 46 documentation pages with no broken internal links. A browser test caught early keyboard focus. Moved focus to the rendered result. Verified a live Django report and extracted the one-page PDF text to check print isolation. Next add CSV and GeoJSON exports.

Suggested commit — feat: add printable institutional activity reports

### 2026-12-21 • Phase 8 register exports

PR #38 merged. Plan manager-only CSV and GeoJSON downloads across all matching register pages. Reuse the register filters and limit columns to asset identity, type, status, coordinates and update time. Verify organization scope, formula-like CSV text, empty sets, geometry and bilingual controls.

Shared register filtering and added streaming CSV and GeoJSON responses, bilingual manager links and synthetic examples. No migrations or dependencies. Passed 50 backend tests, schema and typing checks, 17 Chromium tests and live Django downloads with matching asset IDs. Distinguished boundary and point download labels after a browser test found ambiguity. Exact coordinates require disclosure review before pilot use. Phase 9 starts with API compatibility and publication policy.

Suggested commit — feat: export filtered register assets as CSV and GeoJSON

### 2026-12-21 • Phase 9 API compatibility and publication

PR #39 merged. Plan to define the v1 compatibility boundary, migration process and publication decisions. Verify the policy against the generated contract, access rules and current CI, and link it from contributor and integration guidance.

Added interoperability/api-policy.md and linked it from the API reference, integration strategy, architecture, testing, handbook navigation, README and contributor guide. Updated project trackers. Documented the version boundary, deprecation process and separate review of schema distribution, partner access and record publication. No runtime changes or institutional promises.

Regenerated the contract with uv run backend/manage.py spectacular --validate --fail-on-warn and compared it with the retained Phase 8 schema using diff. Identical across 26 paths and 38 operations. Seven targeted pytest checks passed. CI validates structure but cannot detect meaning changes, so the policy includes manual behavior checks. Strict MkDocs build passed. Checked 47 pages with zero broken internal links. Next assess Water Point Data Exchange compatibility.

Suggested commit — docs: define v1 compatibility and publication policy

### 2026-12-21 • Phase 9 WPDx compatibility assessment

PR #40 merged. Compare v1 exports and observation semantics with the standard linked by WPdx. Check synthetic examples, separate mapping gaps from publication authority and document adapter acceptance cases without submitting data.

Created interoperability/wpdx.md and the wpdx-crosswalk.csv and wpdx-synthetic.csv examples. Linked from the handbook, API and exchange guides, field guide, architecture and project trackers. Compared all 26 field tags in the January 2021 PDF linked from the WPdx sharing page against the crosswalk. Python CSV, JSON and datetime assertions verified the TEST-1 export pair, required and alternative fields, distinct synthetic visits, axis order and UTC rollover. Current status cannot establish visit water presence. No runtime or access changes. No WPdx submission or external validation. Next design an adapter with explicit visit evidence and held-record reasons.

Suggested commit — docs: assess WPdx compatibility against v1 register exports

### 2026-12-21 • Phase 9 interactive API documentation

PR #41 merged. Add authenticated Swagger UI, ReDoc and schema access without changing v1. Serve documentation assets locally, link from the signed-in app and handbook, and verify browser rendering, access and a live request. Preserve the user's untracked schema.yml.

Added signed-in Swagger UI, ReDoc and schema routes in backend/config, a local ReDoc template and tests. Locked drf-spectacular-sidecar via uv, linked the views below Members and updated English and Kiswahili guidance. Explicitly scoped schema generation to /api/v1 to preserve operation IDs. Enabled static file discovery after a live test could not resolve viewer files. Updated tests to consume streamed responses and verified the browser blocked ReDoc's external logo.

Passed uv run pytest (56), mypy, Ruff, 26 Vitest and 17 Chromium tests, production build and strict handbook build with 48 pages and no broken internal links. A separate live Django browser test verified Swagger GET organizations, ReDoc rendering and both downloads. The generated YAML matched the Phase 8 contract byte for byte. The untracked schema.yml was unchanged. Swagger writes use the active account. Next design the external adapter.

Suggested commit — feat: add authenticated Swagger UI, ReDoc and OpenAPI downloads

## 2026-12-21 — Documentation sign-in and Phase 9 visit mapping

Plan to return signed-out readers to either viewer after sign-in, reject arbitrary return URLs and retain protected downloads. Exercise a local WPdx adapter with synthetic evidence, missing fields and replay conflicts. Keep partner transmission disabled.

Django now redirects anonymous viewers to the frontend. Only the two viewer paths can be resumed. Schema downloads still require a session. The mapper reconciles one synthetic batch, holds conflicting revisions and preserves local dates. Cross-batch reconciliation and publication controls remain open. No new dependencies or migrations.

Passed 58 backend tests, Ruff, mypy, 26 frontend unit tests, lint, build and 17 Chromium tests on an alternate port. The proxy test requires CI configuration and was skipped locally.

Suggested commit — fix documentation sign-in and rehearse WPdx visit mapping

## 2026-12-21 — Phase 9 publication controls

Plan a private status-count snapshot, explicit operator approval against a reviewed version, expiry and withdrawal. Test organization boundaries, role removal, snapshot stability and the manager download link. Keep existing asset exports private and avoid public delivery.

Migration 0011 adds Publication. The operator command records the external decision for one frozen summary. The register exposes an active version link only to managers. Precise exports retain their existing private scope. No new dependencies. External approval verification and recall of downloaded copies remain institutional responsibilities.

Verified 59 backend tests, 26 frontend unit tests, 17 local Chromium tests with the CI proxy test skipped, build, lint, Ruff, mypy, schema validation, migration check and strict handbook build with zero broken links. The expiry test uses an interval shorter than the session lifetime to isolate the download decision. Next address data portability.

Suggested commit — feat: control approval and withdrawal of organization summaries

## 2026-12-21 — Phase 9 data portability

Plan a versioned, manager-only ZIP with linked register and maintenance histories, boundaries and row counts. Check organization isolation, private field exclusions, exact readings, role removal and access through Export assets. Keep this separate from publication and backup.

Implemented a private JSON Lines archive using a read-only PostgreSQL snapshot and temporary ZIP. No migrations or new dependencies. The format excludes staff identity fields. Free text and exact locations still require controlled handling. Monitor temporary storage and request timeouts for large transfers. Import and backup restoration remain separate.

Passed 60 backend tests, Ruff, mypy, schema validation, 26 frontend tests, 17 local browser tests with the proxy test reserved for CI, lint, production build and strict handbook checks with zero broken links. Next assess institutional identity federation.

Suggested commit — feat: export a private versioned register archive for managers

## 2026-12-21 — Phase 9 institutional identity federation

Assess local authentication, OIDC and institutional SAML needs. Preserve verified onboarding and organization boundaries. Record the decision, pilot prerequisites, failure tests and rollback. Check handbook links and existing access tests without enabling any provider.

Retain operator-verified Django accounts. A future OIDC trial needs verified identity links, offboarding deadlines and independent recovery. The password recovery command cannot handle accounts without a usable local password. No provider, runtime changes, dependencies or configuration were introduced.

Passed 14 account tests and a strict handbook build with 49 pages and zero broken internal links. Provider scenarios remain untested. Partner delivery remains gated by evidence and approval. Next prepare the Phase 10 privacy review for qualified reviewers.

Suggested commit — docs: assess institutional sign-in and recovery requirements

## 2026-12-21 — Phase 10 privacy review preparation

Map personal data and copies to deployment decisions, screen potential impact assessment triggers against Kenyan sources and define synthetic checks. Separate engineering evidence from qualified review and leave external decisions open.

Prepared the review against the Data Protection Act and General Regulations. The worksheet distinguishes individual rights requests from whole-organization transfers and covers high-risk scenarios, copies and incident reporting. Actual deployment scope, lawful bases, DPIA determination and qualified review remain unresolved. No runtime changes.

Passed 13 selected backend tests and a strict 49-page handbook build with no broken internal links. The proposed institutional exercises have not been conducted. Next assess accessibility while qualified privacy review remains open.

Suggested commit — docs: prepare Kenya privacy and impact assessment review

## 2026-12-21 — Phase 10 accessibility

Check keyboard entry, sign-in transitions, language changes, narrow layouts and screen-reader output with synthetic data. Add regression coverage and separate automated evidence from physical device review.

Reproduced focus loss on service retry. Kept controls focusable while preventing duplicate actions, added a bilingual skip link, landmark structure, named form and explicit focus after session changes. No new dependencies.

Verified Orca 51.2 speech output and retry focus in isolated Chromium 156, 18 local browser tests with one CI proxy test skipped, 26 unit tests, lint and production build. Physical devices, pronunciation and broader workflow testing remain open. Next review dependency and container risks.

Suggested commit — fix: preserve keyboard focus and add bilingual skip navigation

## 2026-12-21 — Phase 10 dependency and container review

Check locked dependencies and the actual PostGIS image separately from the inventory. Record scanner coverage, findings and remediation priorities. Preserve the local database and test the review workflow without exposing credentials.

Pinned direct CI actions and Compose images. The Workbox override cleared four moderate development advisories. Trivy flagged the original Debian 11 base as unsupported. Fresh setup and CI now select a separate PostGIS 3.6 volume. The newer image still has six critical and 298 high package findings. Release review remains open. No existing database was attached or migrated.

Verified the image policy against both digests, clean migrations and 60 backend tests on isolated PostGIS 3.6, frozen pnpm install, 26 frontend unit tests, production build, four offline browser tests, Python and frontend audits, and strict handbook checks with zero broken links. Next rehearse logical backup, restore and rollback before moving existing databases.

Suggested commit — ci: audit dependencies and review pinned database images

## 2026-12-21 — Handbook and Read the Docs refresh

Plan a branded GitHub and handbook entry, role-based reading paths, worked examples and updated operating references. Check hosted subpaths, bilingual navigation, search, logo, download links and mobile layout. Keep build requirements separate from the application.

Reused the application logo in the README, header and favicon. Added responsive survey artwork, version-relative navigation, onboarding, a task directory, status definitions, report and file guidance and a read-only API walkthrough. Updated the setup notes for the PostgreSQL 18 overlay merged in PR #50. Added make docs-check to validate built pages and logo parity. No runtime changes or new dependencies.

Verified the isolated documentation build, 3,980 internal references across 57 pages and negative tests for a missing image, fragment and version escape. Chromium checked navigation, English and Kiswahili search and layouts down to 320 pixels. The final home page layout audit reported zero findings at four widths. Next resume the backup and recovery rehearsal.

Suggested commit — docs: brand and reorganize the MajiNexa handbook and verify links in CI

## 2026-12-21 — Phase 10 recovery rehearsal

Plan a synthetic logical backup on the pinned PostgreSQL 17 and PostGIS 3.5 image. Restore into isolated, empty PostgreSQL 18 and 17 clusters. Measure timing and archive size, compare migrations and application data, exercise spatial access and write replay, and confirm a failed archive cannot be accepted. Keep working databases and existing volumes outside the exercise.

Added make recovery-check and a CI step using disposable offline containers and an in-memory archive. All 17 account and registry models were populated. The 96,067-byte backup took 0.23 seconds. Restores took 0.38 seconds on PostgreSQL 18 and 0.44 seconds on PostgreSQL 17, excluding provisioning and checks. Both matched the 32 migration identifiers and application records. Role, spatial, replay, linked work and fresh write checks passed. A truncated archive failed verification. Neither restored copy included a deliberate later source write.

Ruff and strict handbook checks passed. No new dependencies, existing database changes or live backup. Deployment-scale timing, external roles, protected archive storage and independent review remain open. Next assess DPG evidence.

Suggested commit — ops: rehearse synthetic PostGIS backup, upgrade and rollback

## 2026-12-21 — Phase 10 DPG assessment

Assess the core software at the merged recovery revision against the official standard and software questions. Pin evidence, separate observed behavior from missing proof and assign proposed follow-up roles. Verify links and keep any external submission outside this review.

Assessed DPG Standard v1.1.6 and the software questionnaire at DPGA revision 11d578e against public MajiNexa revision 0c0b156. All nine indicators and three harm-prevention parts are covered. Fourteen evidence entries link to pinned files. Defer submission pending ownership documentation, privacy review, operational safety procedures and dependency review. No external application or institutional claim was made.

Passed 60 backend tests on disposable PostgreSQL 18, strict OpenAPI validation, pinned file and evidence coverage checks, and a strict 57-page handbook build. Next review production readiness and unresolved release risks.

Suggested commit — docs: assess MajiNexa against DPG Standard 1.1.6

## 2026-12-21 — Phase 10 production readiness

Review the deployment baseline, address local configuration blockers and exercise the application entry point with synthetic settings. Preserve the development workflow. Record outstanding release criteria and responsible roles without deploying or claiming approval.

Implemented production settings, a Unix socket Gunicorn entry point, an Nginx example and make deploy-check in CI. The four original deployment warnings were addressed. Two additional HSTS checks are explicitly deferred pending domain owner review. No deployment or release authorization occurred.

Passed the strict 57-page handbook build and link check, Ruff, mypy, uv audit, deployment checks and 67 backend tests on disposable PostgreSQL 18. A temporary loopback Nginx certificate and a separate runtime login exercised the built shell, readiness, CSRF, secure login, scoped organization list and logout followed by 403. Next review outstanding image advisories and obtain target environment evidence.

Suggested commit — ops: validate the production HTTPS application path

## 2026-12-21 — Database image reassessment

Compare the pinned PostgreSQL 18 image with upstream using the same scanner database. Require a measurable improvement and isolated restore tests before changing the candidate. Preserve existing volumes and record remaining risks.

Updated the PostgreSQL 18 development overlay to 5444531ee802. The same Trivy database reported 14 fewer high findings. Two critical and 132 high findings still block release. Added make release-image-check and synthetic policy tests. The normal CI summary remains informational.

Policy fixtures passed and the real release check rejected both builds as expected. The isolated recovery check restored to 18.7 in 0.42 seconds and back to 17.5 in 0.45 seconds. Existing volumes were untouched. Next assess remaining advisories privately and retest replacements.

Suggested commit — security: refresh PostGIS and block releases with severe image findings

## 2026-12-21 — Isolated database candidate and release status

Compare the Alpine PostGIS build against the Debian baseline. Require isolated storage, a pinned image, a release scan and disposable restore checks. Document preview and release boundaries.

The updated Alpine image still had severe findings in gosu. Replaced it with su-exec in the isolated build. Trivy found no matching advisories on ad493f035815. PostgreSQL ran as postgres, restored in 0.66 seconds and rolled back to 17 in 0.48 seconds. All 67 backend tests passed on that image, along with Ruff, policy fixtures and the 57-page handbook check. The default image remains blocked. Next test application compatibility and collation. No tag, release or deployment was created.

Suggested commit — security: build and verify an isolated Alpine database candidate

## 2026-12-21 — Compatibility and preview releases

Compare multilingual ordering and required extensions on disposable restore targets. Keep defaults unchanged on differences. Prepare checksummed alpha artifacts after CI, with owner-triggered draft creation only and no automatic publication.

The initial Alpine order differed from Debian. ICU initialization restored the source ordering on all nine fixtures. Both restores and rollbacks passed with PostGIS and PL/pgSQL. The rebuilt candidate passed the image check. Ruff passed. The alpha packaging smoke test rejected an invalid version and detected tampering. The draft job remains unexecuted to avoid creating a release. Next verify representative deployment data and review the first preview before publication.

Suggested commit — ops: verify ICU restore compatibility and prepare alpha release drafts

## 2026-12-21 — Shared login protection after alpha publication

Record the published alpha and separate future builds. Apply a shared per-address login limit at the single HTTPS proxy. Verify two worker processes enforce one budget while other API requests remain available. Use only loopback, temporary credentials and a stub upstream.

The owner approved v0.1.0-alpha.1 from 0d6eea9. Published the prerelease and verified eight public downloads. Reserved alpha.2 for subsequent CI builds. No additional release or deployment was performed.

Added a shared Nginx limit matching the existing average login rate. Ruff and the loopback HTTPS check passed. The second worker returned 429 after ten immediate requests on the first, other routes remained available and a later request succeeded. Next verify shared addresses and multi-instance behavior in the proposed hosting environment.

Suggested commit — security: share login throttling across Nginx workers

## 2026-12-21 — Bilingual field keyboard navigation

Exercise the path between work orders, linked breakdowns and unfiltered results in Chromium at 320 CSS pixels. Verify stable keyboard focus and translated accessible names using synthetic viewer data. Keep physical-device and screen-reader validation open.

Reproduced focus loss in both languages when clearing a breakdown filter. Restored focus to the summary and named the work order results region. All 12 map browser tests passed on an isolated Vite port, including both keyboard routes at 320 pixels. Physical phone and screen reader checks remain open.

Suggested commit — fix: preserve keyboard focus across linked field records

## 2026-12-21 — Interrupted draft recovery

Allow managers to stop a reviewed upload during a request or retry delay. Preserve the original operation ID for reconciliation. Distinguish a confirmed write followed by local deletion failure. Test cancellation, manual replay and local cleanup failure with synthetic data.

Added Stop upload, immediate cancellation during backoff and separate bilingual guidance for local deletion failure after acceptance. The synthetic Chromium test exercised cancellation, a simulated IndexedDB failure, reload and manual replay with one UUID. Passed 27 unit tests, four production PWA checks, lint and frontend build. The existing bundle size warning remains. Pilot receipt retention and physical device validation remain open.

Suggested commit — fix: preserve offline registrations through interrupted uploads

## 2026-12-21 — Offline inspection capture

Prepare one selected asset online, reuse the encrypted scoped queue and validate observations before storage and after decryption. Require owner matching before receipt replay. Test offline save, reload, review, retry and account isolation. Preserve registration compatibility.

Implemented the shared observation form, encrypted inspection envelope, bilingual review and original-owner check before inspection writes and replay. No schema migration or dependency change. Passed 67 backend tests on disposable PostGIS, OpenAPI validation, Ruff, mypy, 28 frontend unit tests, lint, formatting, production build, 13 online Chromium checks and five PWA checks. Synthetic browser coverage included Nairobi time, zero flow, account isolation, offline reload and retry with the same ID. Physical devices, retention policy and multi-asset rounds remain open.

Suggested commit — feat: capture encrypted offline inspections for a selected asset

## 2026-12-21 — Multi-asset inspection rounds

Keep the existing single-asset path. Let managers build a scoped in-memory list from the register before disconnecting. Require explicit confirmation before discarding edits on switch. Verify separate asset destinations, operation IDs, offline reload recovery and bilingual navigation with synthetic browser tests.

Managers can assemble up to 100 distinct asset references in one tab. The existing shared 100-draft capacity remains unchanged. No new persistent list, dependency, API or schema change. The production Chromium exercise selected across pages, tested duplicate prevention and removal, switched languages at 320 pixels, dismissed and accepted the discard prompt, reloaded offline and checked both asset paths and distinct operation IDs. Passed six PWA checks, 28 frontend unit tests, lint, formatting and build. Physical-device testing remains open.

Suggested commit — feat: prepare multi-asset offline inspection rounds

## 2026-12-21 — Offline breakdown reporting

Extend prepared asset visits to new breakdown reports. Preserve earlier drafts, reject mismatched owners before writes and replay, and verify manual upload and retry against the correct asset without changing service status.

Implemented bilingual record selection and review in prepared visits, strict observation validation, owner checks before incident creation and replay, and refresh of the incident history and register counts. No new dependencies or migration. Passed 67 backend tests on disposable PostGIS, OpenAPI validation, Ruff, mypy, 29 frontend tests, lint, build and six offline browser checks. A simulated dropped response reused the incident operation ID while two inspections retained distinct IDs. Local drafts cannot notify responders. Physical device validation remains open.

Suggested commit — feat: capture breakdown reports on prepared offline visits

## 2026-12-21 — Draft synchronization dashboard

Show bilingual counts and individual upload outcomes during authorized review. Separate incomplete local cleanup from failed uploads, preserve manual retry and discard behavior, and avoid persistent history. Test interrupted requests, retransmission, successful cleanup, privacy resets and small screens.

Added current-review counts and an attention filter. The mixed-queue rehearsal isolated one failed breakdown, retained two pending inspections, retried the breakdown with the same operation ID and reached three completions. Verified cleanup classification, reset on reopening and Kiswahili width at 320, 420, 768 and 1280 pixels. Passed six PWA checks, 29 unit tests, lint, build and the Unslop UI scan. No API or storage change. Physical device testing remains open.

Suggested commit — feat: show draft upload outcomes during review

## 2026-12-21 — Reviewed batch synchronization

Send only explicitly selected, verified drafts in order. Reuse each operation UUID and preserve individual outcomes. Continue after validation rejection and stop on access, transport, throttling, cleanup or cancellation errors. Verify partial success, retry identity and hidden selections.

Added selection and sequential processing to authorized draft review without changing storage or the API. A simulated 403 stopped subsequent writes. A 400 allowed the next selected upload, the unchecked record stayed pending and the failed draft retained its UUID on retry. Passed seven production PWA checks, 30 unit tests, lint and build. Physical device validation remains open.

Suggested commit — feat: send selected drafts with per-record recovery

## 2026-12-22 — Phase 5 draft corrections

Build on merged PR #68. Reuse bilingual capture fields and validation in authorized review. Preserve the original target, scope and UUID. Prevent stale writes and lock uncertain uploads through reload. Verify invalid input, cancellation, encrypted persistence and batch retries in the production PWA.

Updated App, DraftQueue, shared field components, draft storage and PWA scenarios. An authorized editor survives disconnection. Each revision compares the IV inside the write transaction. The encrypted editable flag is removed before upload. Older records and ambiguous attempts require unchanged replay. No server, dependency or configuration change.

Ran pnpm build, pnpm lint, pnpm exec vitest run src, pnpm exec playwright test -c playwright.pwa.config.ts and make docs-check. Passed 30 unit tests and seven Chromium PWA checks. Fixed the full-queue test to open review directly after capture was denied. Verified competing edits, offline corrections, cancellation, reload, interrupted uploads, cleanup and corrected batch retry. Next, exercise these flows on physical devices and review recovery for older drafts.

Suggested commit — feat: validate and edit encrypted field drafts before upload

## 2026-12-22 — Phase 1 foundation verification

Confirm the live handbook address and inspect the JavaScript runtimes actually downloaded by Foundation. Close the two backlog entries only with hosted content, pinned manifests and a successful main run.

Used curl to verify HTTP 200, the canonical URL, source repository and the new field guide heading after PR #69. Used gh run view --log on [successful main run 50892747375](https://github.com/snipher-marube/majinexa/actions/runs/50892747375) and inspected each downloaded action at its exact commit. Both Trivy actions are composite. All JavaScript steps, including nested cache restore and save, declare node24. The pinned workflows already met the requirement. No workflow changes needed.

Updated the publishing guide, backlog, status, roadmap and changelog. make docs-check verified 4,043 references across 57 pages. git diff --check passed. Future action updates should include nested manifests. Institutional access policy review still needs authorized participants.

Suggested commit — docs: verify hosted handbook and Foundation action runtimes

## 2026-12-22 — Phase 2 access changes during an active session

Exercise two organizations and two independent sessions on synthetic data. Verify that demotion and revocation remove permissions on the next request, including receipt replay, without disturbing the other organization. Check actor, recipient, role and organization in the event history. Keep institutional acceptance open.

Added a registry regression test and documented the access exercise in the roles guide and domain model. Updated status, backlog, roadmap and changelog. Existing enforcement passed without application changes. After demotion, the original session retained read access but could no longer retrieve receipts or keys. Revocation removed register access. The second organization retained its manager and its history stayed empty.

uv run --locked pytest -q passed all 68 tests on local PostGIS. Switched the test to Django's headers argument after mypy rejected expanded keyword arguments. Ruff checks, formatting and mypy passed. Institutional owners still need to decide role suitability, recovery authority and device handover arrangements.

Suggested commit — test: verify live role changes and scoped draft replay

## 2026-12-22 — Phase 5 draft storage recovery

Test signing secret replacement and restoration with synthetic keys. Simulate a draft disappearing during review. Stop the batch before any stale write, clear the obsolete review, offer bilingual recovery guidance and confirm surviving rows can be reopened. Document device reconciliation and evidence still needed before field use.

Updated DraftQueue, registry and PWA tests, field and recovery guides, offline architecture and project trackers. A missing first selection closed review with bilingual guidance, sent zero requests and left two surviving drafts unselected after authorization. A synthetic fallback signing secret did not preserve the original draft key. Restoring the original test setting reproduced it. No deployment secrets or databases were rotated.

Passed uv run --locked pytest -q (69), Ruff and mypy, pnpm build, lint, Vitest (30), production Playwright (8) and make docs-check (57 pages). Next validate actual device eviction and agree retention and rotation procedures with custodians.

Suggested commit — fix: close stale draft reviews and verify storage recovery

## 2026-12-22 — Phase 5 receipt retention review

Give host operators a read-only count of receipts before and from a proposed cutoff for one organization. Reject ambiguous times and unknown organizations. Test boundary inclusion, isolation and delayed registration, inspection and breakdown replay without exposing response bodies. Leave retention and retry policy open.

Added receipt_review and registry tests. One aggregate query counts both groups after an organization check. The command prints only a UTC cutoff and counts. Tests cover an empty organization, unrelated records, exact boundary, offset conversion, invalid dates, unchanged rows and original timestamps after delayed replay. No schema, API or retention changes.

Ran uv run --locked pytest -q (74 passed), Ruff checks and formatting, mypy and command help. Updated recovery, data architecture and synchronization guidance and project trackers. A count cannot determine which devices still need replay protection. Agree retry and retention periods with institutional owners before pilot.

Suggested commit — feat: review scoped receipt counts and verify delayed replay

## 2026-12-22 — Phase 10 draft keyboard navigation

Check review, editing, invalid input, confirmation and return to main content in English and Kiswahili at 320 CSS pixels. Verify keyboard focus and accessible names in the production PWA without preserving review data after exit. Keep physical device and screen reader evaluation open.

Both new keyboard tests initially failed at the review heading. Updated DraftQueue, AssetReports and App to focus review and editor headings, repeated errors, saved messages and main content on exit. Draft action descriptions reference the visible record title. Extended the PWA tests and documented the keyboard route and review lifecycle.

Passed pnpm build, lint, 30 Vitest tests, 10 production Playwright checks, 20 browser tests and the separate Django proxy check. Port 5173 was occupied, so temporary Playwright configurations selected alternate loopback ports. make docs-check verified 4,061 references across 57 pages. Next verify speech and touch behavior on physical devices.

Suggested commit — fix: guide keyboard focus through bilingual draft corrections

## 2026-12-22 — Phase 10 draft screen reader rehearsal

Run the bilingual draft correction scenarios with Orca and headed Chromium in an isolated virtual desktop. Inspect synthetic speech text for the selected record, error, confirmation and return controls. Keep debug traces outside the repository and distinguish speech generation from audio and physical device validation.

Added make draft-speech-check, a Python rehearsal and a headed Playwright configuration. Browser focus checks passed while Orca skipped some controls. Disabled automatic page reading in the isolated profile, used native Tab events and paused after navigation. The finish action and saved status could arrive out of order. DraftQueue now focuses the finish button with the confirmation as its description. Updated PWA expectations, architecture, accessibility instructions and project trackers.

Both Orca speech sequences passed at 320 pixels. Ran the normal PWA suite separately because Vite locks the project during preview. Passed 10 PWA checks, 30 Vitest tests, lint, build, Prettier, Ruff, mypy and make docs-check. Temporary speech traces were removed. Next check pronunciation, automatic reading and touch on physical devices.

Suggested commit — fix: announce draft confirmation with the finish action

## 2026-12-22 — Phase 10 recovery of field write receipts

Extend the disposable PostgreSQL recovery and rollback exercise to keyed registrations, inspections and breakdowns. Compare original responses after restore, reject changed bodies and wrong owners, verify draft key scope with a retained synthetic secret and check that a post-snapshot receipt is absent. Use synthetic data only. Existing volumes, pilot approval and production recovery objectives stay outside the rehearsal.

Updated scripts/recovery.py, the recovery guide, synchronization architecture and project trackers. The rehearsal retains synthetic replies and keys in memory separately from the dump. Validated original replies after incident progress, mismatched owners, changed payloads, viewer and foreign key denial, and new keyed writes. The deliberate post-dump write and receipt were missing on both restored databases.

make recovery-check passed twice on disposable Debian PostgreSQL 18 and 17 targets. Corrected optional membership handling, model manager lookup and spatial parameter typing after expanding mypy coverage to the rehearsal. Passed 74 backend tests with uv run --locked pytest -q, Ruff and mypy. No existing volume was touched. Next repeat at representative scale with agreed recovery objectives and an independent operator.

Suggested commit — test: verify field draft receipts across database recovery and rollback

## 2026-12-22 — Responsive frontend and popovers

Use the available width with narrow gutters and keep the bilingual register readable from small phones through wide desktops. Move coordinates, exports and API documentation into dismissible popovers. Preserve role checks, keyboard operation, offline workflows and download scope. Check real Chromium layouts, long labels, focus return and overflow at multiple widths.
