# 2026-12-20

Phase 0 baseline documented. Phase 1 works locally. Foundation passed on main in run 50639759071, including Trivy SBOM generation and preview upload. No deployment or publication.

Phase 2 feature branch adds audited membership revocation and session-scoped organization and administrative unit APIs. Local verification passed. No login or privileged onboarding yet.

## Next decision

Choose who verifies the first manager and whether the pilot uses local accounts or an institution-controlled identity provider. Proposed default is local Django accounts with operator-verified provisioning and no self-registration. This determines recovery, revocation and responsibility for identity proofing. Confirm before enabling privileged onboarding. The provisional roles require validation.

## Evidence

PostGIS 3.5 on PostgreSQL 17 passed migrations and seven pytest cases. Django readiness returned ready. Ruff, mypy, strict MkDocs, OpenAPI validation, frontend lint, Vitest, production build and Chromium language switching passed locally. Browser readiness was mocked. See the journal for scope and commands.
