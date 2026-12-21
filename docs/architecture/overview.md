# Architecture overview

The React client and Django REST API share a browser origin through Vite during local development. Django owns authorization, validation and database transactions. Compose runs PostgreSQL with PostGIS. The [deployment design](deployment.md) describes the separate production proposal.

```mermaid
flowchart TB
    subgraph Device
      UI[React and TanStack Query]
      UI -->|Language and encrypted drafts| DB[(IndexedDB)]
      SW[Production service worker] --> Shell[Static app shell]
    end
    UI -->|Session cookie and CSRF| V[Vite API proxy]
    V --> A[Django REST Framework]
    A --> Accounts[accounts]
    A --> Registry[registry]
    Accounts --> PG[(PostgreSQL and PostGIS)]
    Registry --> PG
    UI -. Optional raster requests .-> Tiles[Approved tile provider]
```

Django serves [interactive documentation](../interoperability/api.md#interactive-documentation) and the generated schema through authenticated, uncached views outside the v1 contract. The packaged sidecar supplies local viewer assets. The URL configuration exposes only the required static files.

The [v1 policy](../interoperability/api-policy.md) covers the HTTP contract, offline retry behavior, report definitions and downloadable file layouts. Review changes against both the generated schema and client behavior.

For exchange, distinguish the current asset record from an observation at a specific time. The [WPdx assessment](../interoperability/wpdx.md) explains which visit facts require additional evidence.
The [local WPdx adapter](../interoperability/wpdx.md#local-adapter) accepts scoped visit evidence in memory. It has no register query or delivery channel.

## Where to look in the code

| Concern | Entry points relative to repository root |
| --- | --- |
| Environment, database and routes | `backend/config/settings.py`, `backend/config/urls.py` |
| Session and role enforcement | `backend/accounts/api.py`, `members.py`, `services.py` |
| Asset writes and receipt replay | `backend/registry/api.py`, `receipts.py` |
| Boundary exchange and map queries | `backend/registry/boundaries.py`, `spatial.py`, `frontend/src/AssetMap.tsx` |
| Incident transitions | `backend/registry/incident_updates.py`, `frontend/src/AssetReports.tsx` |
| Register navigation and work orders | `frontend/src/Register.tsx`, `Maintenance.tsx` |
| Offline collection | `frontend/src/DraftQueue.tsx`, `drafts.ts`, `sendDraft.ts`, `frontend/vite.config.ts` |

## Follow a record

```mermaid
flowchart LR
    A[Water asset] --> S[Service status history]
    A --> I[Inspection and condition]
    A --> B[Breakdown report]
    B --> H[Progress and resolution notes]
    B -->|Optional link| W[Work order]
    W --> M[Assignment history]
    W --> R[Repair updates]
    A -->|Standalone request| W
```

An asset can still supply water while its physical condition is poor. Changing an incident to resolved leaves the service status unchanged. A work order records a request. It provides no proof that a repair was completed.

## Trace a linked work order

1. The manager selects a breakdown on an asset. The form keeps the report identifier until submission or unlinking.
2. The client posts the priority, instructions and optional incident ID with a CSRF token and operation UUID.
3. Django checks manager authority and locks the organization. It resolves the asset within that organization and checks that the incident belongs to the asset.
4. The order and keyed receipt commit together. An unchanged retry can retrieve the prior response. The client refreshes the order list.
5. Selecting the order’s report number requests the asset’s incidents with an ID filter. Membership checks still apply.

Read the [domain relationships](domain-model.md), [data and migration notes](data-architecture.md) and [synchronization rules](synchronization.md) before changing write paths.

[Publication controls](../interoperability/api-policy.md#open-data-publication-controls) store a frozen status summary separately from live exports. The operator command locks the organization during decisions. The register and download use the same membership, approval, expiry and withdrawal checks. The download serializes only the reviewed fields.

The [portable register](../interoperability/standards.md#portable-register-version-1) uses a read-only PostgreSQL repeatable-read transaction. Django checks manager access inside the snapshot and writes explicit fields in batches to a temporary ZIP. The transaction ends before transfer. Allow private temporary disk space for concurrent archives and check server timeouts against expected volumes. Role changes affect subsequent requests. They cannot recall copies or stop a transfer already authorized.
