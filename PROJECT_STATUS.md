# 2026-12-20

Phase 0 baseline documented. Phase 1 works locally. Foundation passed on main in run 50639759071, including Trivy SBOM generation and preview upload. No deployment or publication.

PR #10 merged. Operator-assisted account recovery and private session activity implemented on feat/account-recovery.

## Next work

Local Django authentication and operator-verified onboarding were selected. No self-registration. Next confirm institutional role, revocation and recovery policies and review audit coverage.

## Evidence

PostGIS 3.5 on PostgreSQL 17 passed migrations and eighteen pytest cases. Django readiness returned ready. Ruff, mypy, strict MkDocs, OpenAPI validation, frontend lint, Vitest, production build and Chromium language switching passed locally. Browser API responses were mocked. See the journal for scope and commands.

Local startup with python-decouple verified from backend with the activated environment. The test suite now has 18 passing cases.

Local entry points verified with make dev and the proxied readiness check.

Both synthetic demo roles signed in through the local browser proxy. No password changes required.
