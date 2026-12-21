# Project status · 21 December 2026

**Phase 9 is underway.** [PR #39](https://github.com/snipher-marube/majinexa/pull/39) completed Phase 8 with filtered asset exports. The [API compatibility and publication policy](docs/interoperability/api-policy.md) is ready for review. Next assess Water Point Data Exchange compatibility using synthetic examples.

## Available now

- Operator-provisioned Django accounts, manager and viewer roles, organization-scoped access and activity records.
- Water asset registration, status history, coordinate and boundary filters, MapLibre and administrative GeoJSON exchange.
- Encrypted drafts for new registrations in a prepared tab, manual review, bounded retries and stale status detection.
- Inspections, incident progress, optional measurements and work orders linked to the same asset.
- Institutional reports, area comparisons, service and maintenance dashboards, and manager-only CSV and GeoJSON register downloads.

## What still needs decisions

The browser uses register pages. The incremental feed is available to API clients. Offline inspection capture, independent verification of repairs and institutional approval of export permissions are outstanding. Review role definitions, operational vocabulary, location disclosure, receipt retention, key rotation, device custody and recovery targets with the relevant owners before a pilot.

## Verification baseline

The assignment change passed 43 backend tests, 26 frontend unit tests, 11 browser checks. The prior navigation baseline also passed four production PWA checks. A separate isolated live test covered manager login, first registration, incident reporting and assignment of a linked work order. See the [journal](docs/project/development-journal.md) for the scope and the [testing guide](docs/development/testing.md) to repeat the automated checks.

The repository includes Read the Docs build settings. The hosted URL still needs confirmation after import. The handbook review covers setup, daily use, engineering, operations and evaluation proposals. No institutional pilot, compliance certification or production deployment is claimed.

[Handbook](docs/index.md) · [Backlog](TASKS.md) · [Roadmap](ROADMAP.md)
