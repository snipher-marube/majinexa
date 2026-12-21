# Decision 0002 — Field register

## Decision

The first registry release uses organization-scoped UUID assets and a short operator-assigned code unique within each institution. Preserve point locations in PostGIS with SRID 4326. Validate longitude and latitude before constructing the point in that order. Provisional types include boreholes, wells, springs, public taps, tanks and other assets. Local teams must validate the vocabulary.

Allow managers to register assets and change status. Record the initial status and each change with the responsible account and server time in the same transaction. Do not record duplicate events for unchanged status. Viewers can read the register and history. The authorized organization comes from the URL and active membership. Access to exact coordinates requires policy review before field use.

## Consequences

Editing static details and retiring an asset require separate policy decisions. Concurrent status updates serialize and the latest accepted update wins. Offline conflict handling, public maps, bulk imports and diagram accuracy are outside this milestone. The sign-in illustration is schematic.

## Subsequent changes

Phase 5 added a required expected_updated_at value for status writes. A stale request now returns 409 for review. See [synchronization](../architecture/synchronization.md) for the implemented behavior.
