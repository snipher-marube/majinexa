# 2026-12-20

Phase 0 baseline documented. Phase 1 works locally. Foundation passed on main in run 50639759071, including Trivy SBOM generation and preview upload. No deployment or publication.

PR #11 merged. Phase 3 online field register implemented on feat/asset-registry. Managers register assets and change status. Viewers can read records and history.

## Next work

Local Django authentication and operator-verified onboarding were selected. No self-registration. Next implement Phase 4 spatial queries and accessible mapping. Role, recovery, classification and location-sharing policies still need institutional review.

## Evidence

PostGIS 3.5 on PostgreSQL 17 passed migrations and 25 pytest cases. Django readiness returned ready. Ruff, mypy, strict MkDocs, OpenAPI validation, frontend lint, Vitest, production build and Chromium language switching passed locally. The register browser test uses simulated data. Live local sign-in confirmed both demo roles. See the journal for scope and commands.

Local startup with python-decouple verified from backend with the activated environment. The test suite now has 25 passing cases.

Local entry points verified with make dev and the proxied readiness check.

Both synthetic demo roles signed in through the local browser proxy. No password changes required.
