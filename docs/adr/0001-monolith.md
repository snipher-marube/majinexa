# Decision 0001 — Modular monolith

**Accepted by project mandate.** Keep account management and the water asset register in one Django application with a shared PostgreSQL database.

## Context

Assigning a repair requires an active membership in the asset's organization. A membership change can invalidate that assignment. Both workflows also retain history. Splitting the services would require coordination between separate stores for those operations.

## Decision

The accounts module owns users, grants and administrative units. The registry owns assets, spatial boundaries and field activity. The modules share transactions, migrations and a release cycle. The [architecture overview](../architecture/overview.md) traces an example write.

## Consequences

A failed write can roll back the operational record and its history together. Operators deploy and recover one database. Changes to shared authorization and organization locks require tests across both modules. Direct database writes can bypass these checks.

Revisit the boundary if measured workloads require independent scaling or distinct operators must control the data stores. Before a split, specify how to preserve [retry and conflict handling](../architecture/synchronization.md) and reconcile revoked assignments.
