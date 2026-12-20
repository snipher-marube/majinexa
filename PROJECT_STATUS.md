# 2026-12-20

Phase 0 baseline documented. Phase 1 works locally. Foundation passed on main in run 50639759071, including Trivy SBOM generation and preview upload. No deployment or publication.

PR #8 merged. Local accounts, first-manager provisioning, sign-in, logout and manager history are implemented on feat/session-audit.

## Next work

Local Django authentication and operator-verified onboarding were selected. No self-registration. Next implement controlled membership administration for existing organizations and confirm role and recovery policies before pilot.

## Evidence

PostGIS 3.5 on PostgreSQL 17 passed migrations and ten pytest cases. Django readiness returned ready. Ruff, mypy, strict MkDocs, OpenAPI validation, frontend lint, Vitest, production build and Chromium language switching passed locally. Browser API responses were mocked. See the journal for scope and commands.

Local startup with python-decouple verified from backend with the activated environment. The test suite now has 11 passing cases.

Local entry points verified with make dev and the proxied readiness check.
