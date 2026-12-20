# 2026-12-20

Phase 0 baseline documented. Phase 1 works locally. Foundation passed on main in run 50639759071, including Trivy SBOM generation and preview upload. No deployment or publication.

PR #12 merged. Phase 4 adds optional MapLibre views, PostGIS bounding boxes and list-only geographic search on feat/spatial-register.

## Next work

Local Django authentication and operator-verified onboarding were selected. No self-registration. Next implement scoped administrative boundaries and GeoJSON exchange. Role, recovery, classification and location-sharing policies still need institutional review.

## Evidence

PostGIS 3.5 on PostgreSQL 17 passed migrations and 26 pytest cases. Django readiness returned ready. Ruff, mypy, strict MkDocs, OpenAPI validation, frontend lint, Vitest, production build and Chromium language switching passed locally. The register browser test uses simulated data. Live local sign-in confirmed both demo roles. See the journal for scope and commands.

Local startup with python-decouple verified from backend with the activated environment. The test suite now has 26 passing cases.

Local entry points verified with make dev and the proxied readiness check.

Both synthetic demo roles signed in through the local browser proxy. No password changes required.
