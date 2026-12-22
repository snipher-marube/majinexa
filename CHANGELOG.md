# Unreleased
- The register uses the available screen width with narrow margins. Coordinate filters, manager exports and API documentation open in dismissible popovers.
- Extended synthetic database recovery and rollback to check draft key access, registration and observation retries, and receipt loss after the backup cutoff.
- After a draft correction, focus moves directly to the finish button with the save confirmation as its description. Added an optional Linux Orca rehearsal.
- Keyboard focus follows draft review, validation errors and save confirmation. Edit, send and discard buttons describe their associated record.
- Added the read-only receipt_review command for organization-specific counts before and from a proposed cutoff.
- Stop a reviewed batch when a pending draft changes or disappears. Reopen review to check surviving drafts and select them again.
- Added a two-session regression test and operator exercise for role changes, draft retries and membership history across organizations.
- Verified the published handbook address and Node 24 runtimes for Foundation actions, including nested Trivy steps.
- Correct registrations, inspections and breakdowns in a prepared bilingual editor. Older drafts and uncertain uploads require unchanged retry. Update all browser tabs before collection.
- Managers can send a reviewed selection of drafts in order, stop remaining uploads and retry individual failures.
- Added bilingual upload counts and a filter for drafts needing attention during authorized review.
- Save encrypted breakdown reports during prepared visits and send them after reconnecting. Upgrade the API first for draft owner checks.
- Prepare offline inspection rounds across register pages and switch assets with a warning before discarding unsaved observations.
- Managers can prepare a selected asset for offline inspections. Saved drafts retain observation time and readings for account-checked manual upload. Update the API before the frontend.
- Added Stop upload and bilingual recovery guidance when the register accepts a draft but the browser cannot remove it.
- Return keyboard focus to the breakdown summary after clearing a filter and name the work order results region in both languages.
- Added shared login throttling to the Nginx example and a two-worker HTTPS regression check.

# [v0.1.0-alpha.1](https://github.com/snipher-marube/majinexa/releases/tag/v0.1.0-alpha.1) · 21 December 2026

First public development preview for synthetic data.

## 2026-12-21
- Added versioned alpha bundles and owner-triggered draft prereleases. Fresh Alpine candidates use ICU and verify sorting and installed extensions during recovery.
- Added an isolated Alpine database build, non-root and recovery checks, and a strict candidate scan. Documented preview and release boundaries.
- Updated the PostgreSQL 18 development image and added a release check for high and critical advisories and tested its policy in CI.
- Added production Django settings, a Gunicorn entry point, an Nginx example and deployment checks in CI. Release remains on hold.
- Assessed DPG Standard v1.1.6 against a pinned software revision. Documented gaps and proposed follow-up without claiming recognition.
- Added `make recovery-check` and CI coverage for an isolated synthetic backup, PostgreSQL 18 restore and rollback to PostgreSQL 17.
- Refreshed the README and Read the Docs handbook with the application logo, task directory, first-session and API walkthroughs, report guidance and an automated link check.
- Pinned database images and CI actions, added advisory checks and updated the Workbox build dependency. Fresh setups and CI use PostGIS 3.6 on a separate volume. Existing volumes remain on 3.5 pending recovery rehearsal.
- Added a bilingual skip link and predictable focus after sign-in, sign-out and connection retries.
- Prepared Phase 10 privacy screening, data flow inventory and synthetic exercises for qualified review.
- Assessed institutional sign-in options and documented prerequisites for a future pilot. Authentication remains local.
- Added a manager-only ZIP of linked organization records with a versioned manifest and per-file counts.
- Added operator review, expiry and withdrawal for frozen organization summaries. Apply registry migration 0011 before serving register requests.
- Return readers to Swagger or ReDoc after sign-in. Added a local WPdx mapper for synthetic visits.
- Added signed-in Swagger UI, ReDoc and YAML/JSON downloads with local viewer assets. Run `uv sync --locked` and restart Django after upgrading.
- Assessed the [January 2021 WPdx standard](docs/interoperability/wpdx.md) against register exports and added a field crosswalk and synthetic visit examples.
- Documented [v1 compatibility, migration and publication decisions](docs/interoperability/api-policy.md). Existing routes and payloads are unchanged.
- Added manager downloads for CSV and GeoJSON asset points across all matching register pages.
- Added a printable institutional report for inspections, breakdowns, resolutions, work orders and completions recorded in a UTC date range.
- Added geographic service summaries with links from boundary rows to the area dashboard, map and asset list.
- Linked maintenance counts to work orders and added completion share and mean elapsed time for currently completed orders.
- Added incident counts and status filters linked to asset rows, map markers, breakdown reports and work orders.
- Added service status counts and shares across all register pages. Select a status to filter records and the map.
- Condensed the register controls, marked expandable rows and added keyboard return from long asset histories.
- Connected breakdowns and orders in both directions. Managers can review the recorder and manual assignment revision for each repair entry.
- Added repair updates, reopening and member-readable work order history. Apply registry migration 0010.
- Added work order assignment and manager-only change history. Apply registry migration 0009 before use.
- Reorganized the project handbook with English and Kiswahili field guides, a documented local preview, updated engineering and operations notes, and a standalone Read the Docs build configuration.

- Added register shortcuts for inspections, breakdowns and work orders. Managers can start with an empty register. Linked orders open the original breakdown and status history.

## 2026-12-20

- Added project governance, architecture, co-design and deployment guides.
- Added PostGIS Compose service, Django probes and bilingual React service status.
- Added UUID accounts, organization membership checks, grant history and automated checks.

- Fixed Foundation job setup by pinning Trivy v0.36.0. Verified hosted preview delivery.

- Added session-scoped organization and administrative geography APIs, membership revocation and grant history migration.

- Added bilingual local sign-in and logout, verified-operator provisioning and manager-only membership history.

- Django uses python-decouple to read the root .env for direct management commands and identifies missing configuration by name.

- Added Make commands for separate and combined development servers with configurable ports.

- Added manager-only membership administration, transactional role changes and bilingual controls for existing accounts.

- Fixed Vite host forwarding for session login and separated request rejection from password errors.

- Added operator-assisted password recovery, prior session invalidation and bilingual private account activity.

- Introduced the bilingual water asset registry with scoped creation, operational status history and PostGIS coordinates. Redesigned sign-in and moved membership administration below the register.

- Added optional MapLibre markers and organization-scoped area filtering with keyboard-accessible coordinate entry.

- Added GeoJSON boundary import and download, mapped administrative filters and a network-free raster tile estimator.

- Added a bilingual PWA shell and IndexedDB language preference. Added replay protection for keyed asset registrations and status updates.

- Added bilingual field mode, encrypted local registration drafts and manager-reviewed submission with durable retry IDs.

- Added an organization change feed. Status PATCH now requires expected_updated_at from the register. Managers review refreshed records after a conflict.

- Reviewed draft uploads retry temporary failures twice with the original operation ID. Leaving the queue cancels pending retries.

- Validate registration drafts before saving and after decryption. Recheck unreadable drafts with fresh manager access while retaining them on the device.

- Field mode limits pending drafts to 100 per account and organization, preserves input on quota failures and closes draft review when the page is hidden.

- Added online field inspections with bilingual condition history, manager-only recording and migration registry.0004_inspection.

- Added categorized breakdown reports in English and Kiswahili with a separate per-asset history and migration registry.0005_incident.

- Added manager incident updates with required notes, stale-write protection, reopening and bilingual history. Migration registry.0006 starts prior reports at reported.

- Added optional flow and pressure readings and internal record codes for inspections and breakdowns. Apply registry migration 0007.

- Added bilingual work orders with routine and urgent priorities, optional same-asset incident links and migration registry.0008_work_order.
