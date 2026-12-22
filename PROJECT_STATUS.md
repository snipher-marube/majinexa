# Project status · 22 December 2026

**Phase 10 is underway.** [PR #41](https://github.com/snipher-marube/majinexa/pull/41) merged the WPdx assessment. Signed-in users can [browse and download the API contract](docs/interoperability/api.md#interactive-documentation). The [local adapter](docs/interoperability/wpdx.md#local-adapter) maps synthetic visits. [Publication controls](docs/interoperability/api-policy.md#open-data-publication-controls) cover frozen status summaries. [Private register transfers](docs/interoperability/standards.md#portable-register-version-1) are available. [Identity federation assessed](docs/interoperability/identity.md). Retain verified local accounts. The [privacy review worksheet](docs/security/data-protection.md) awaits qualified review. [Keyboard and Orca checks](docs/development/accessibility.md) cover sign-in. [Bilingual keyboard tests](docs/development/accessibility.md#linked-breakdowns-and-work-orders) cover linked field records. [Draft correction keyboard checks](docs/development/accessibility.md#draft-review-and-correction) passed in both languages at 320 pixels. [Orca registration draft checks](docs/development/accessibility.md#check-draft-announcements-with-orca) verified generated speech text in both languages. Physical device review remains open. [Image review](docs/security/dependencies.md) found outstanding critical and high advisories. [Synthetic recovery](docs/deployment/backup-recovery.md) passed on PostgreSQL 18 and 17. The [internal DPG assessment](docs/dpg/compliance-matrix.md) recommends deferring submission. [Production review](docs/deployment/production.md) completed with 67 backend tests and a local HTTPS rehearsal. Production deployment remains on hold. Use `make release-image-check` for the selected database candidate. The [Alpine evaluation](docs/security/dependencies.md#alpine-evaluation) passed synthetic recovery and an initial scan. All 67 backend tests passed locally. [Sorting and extension checks](docs/security/dependencies.md#sorting-and-extension-compatibility) passed on synthetic data. Published [v0.1.0-alpha.1](https://github.com/snipher-marube/majinexa/releases/tag/v0.1.0-alpha.1) and verified eight downloads. [Shared login limits](docs/deployment/production.md#shared-login-limit) passed a two-worker loopback test. Target network validation remains open. Partner delivery awaits approval.
Start with the [published handbook](https://majinexa.readthedocs.io/en/latest/) or the [task directory](docs/guide/tasks.md). Run `make docs-check` to verify the local build.

## Available now

- [Responsive register and popovers](docs/development/accessibility.md#responsive-register-and-popovers) for coordinate filters, manager exports and API documentation.
- Operator-provisioned Django accounts, manager and viewer roles, organization-scoped access and activity records.
- Water asset registration, status history, coordinate and boundary filters, MapLibre and administrative GeoJSON exchange.
- Encrypted drafts for new registrations, [breakdowns](docs/guide/field-guide.md#save-a-breakdown-offline) and [multi-asset inspection rounds](docs/guide/field-guide.md#prepare-an-inspection-round) in a prepared tab, [offline corrections](docs/guide/field-guide.md#correct-a-saved-draft), [reviewed batches](docs/guide/field-guide.md#send-selected-drafts), [upload dashboard](docs/guide/field-guide.md#check-draft-uploads), [interruptible retries and cleanup recovery](docs/guide/field-guide.md#collect-new-assets-offline) and stale status detection.
- Inspections, incident progress, optional measurements and work orders linked to the same asset.
- Institutional reports, area comparisons, service and maintenance dashboards, and manager-only CSV and GeoJSON register downloads.

## What still needs decisions

The browser uses register pages. The incremental feed is available to API clients. Physical-device validation of inspection rounds, independent verification of repairs and institutional approval of export permissions are outstanding. Review role definitions, operational vocabulary, location disclosure, receipt retention, key rotation, device custody and recovery targets with the relevant owners before a pilot.

## Verification baseline

The [restore rehearsal](docs/deployment/backup-recovery.md#drafts-after-a-restore) verified two manager keys and four original receipts on PostgreSQL 18 and 17. Both targets lacked a keyed write accepted after the snapshot.

The [receipt review command](docs/deployment/backup-recovery.md#review-receipt-retention) counts one organization’s receipts around a proposed cutoff. All 74 backend tests passed, including delayed retries of registrations, inspections and breakdowns. Retention and retry windows remain open.

The [device recovery rehearsal](docs/deployment/backup-recovery.md#reconcile-device-drafts-before-planned-rotation) covers synthetic signing changes and simulated storage loss. Physical eviction and institutional retention decisions remain open.

The [active-session access exercise](docs/guide/roles.md#verify-a-change-in-access) passed as part of 68 backend tests. Institutional role and recovery approval remains open.

The assignment change passed 43 backend tests, 26 frontend unit tests, 11 browser checks. The prior navigation baseline also passed four production PWA checks. A separate isolated live test covered manager login, first registration, incident reporting and assignment of a linked work order. See the [journal](docs/project/development-journal.md) for the scope and the [testing guide](docs/development/testing.md) to repeat the automated checks.

Verified the public Read the Docs address and [hosted draft corrections](https://majinexa.readthedocs.io/en/latest/guide/field-guide/#correct-a-saved-draft) on 22 December 2026. The JavaScript actions in the [verified Foundation run](https://github.com/snipher-marube/majinexa/actions/runs/50892747375) use Node 24. The handbook review covers setup, daily use, engineering, operations and evaluation proposals. No institutional pilot, compliance certification or production deployment is claimed.

[Handbook](docs/index.md) · [Backlog](TASKS.md) · [Roadmap](ROADMAP.md)
