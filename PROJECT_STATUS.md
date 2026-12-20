# 2026-12-20

Phase 0 baseline documented. Phase 1 works locally. Foundation passed on main in run 50639759071, including Trivy SBOM generation and preview upload. No deployment or publication.

Phase 2 has a UUID user, organizations, membership constraints and an internal manager grant service with transactional history. Cross-organization grants and inactive managers are denied in tests. No public account access, general audit system or geography yet.

## Next decision

Choose who verifies the first manager and whether the pilot uses local accounts or an institution-controlled identity provider. Proposed default is local Django accounts with operator-verified provisioning and no self-registration. This determines recovery, revocation and responsibility for identity proofing. Confirm before enabling privileged onboarding. The provisional roles require validation.

## Evidence

PostGIS 3.5 on PostgreSQL 17 passed migrations and four pytest cases. Django readiness returned ready. Ruff, mypy, strict MkDocs, OpenAPI validation, frontend lint, Vitest, production build and Chromium language switching passed locally. Browser readiness was mocked. See the journal for scope and commands.
