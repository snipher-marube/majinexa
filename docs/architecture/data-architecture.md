# Data architecture

The [recovery exercise](../deployment/backup-recovery.md) compares applied migrations and serialized records across disposable PostgreSQL 17 and 18 instances. Keep logical database archives separate from manager downloads and device drafts.

Use PostgreSQL with PostGIS. Scope uniqueness by organization and use UUIDs for offline records. Check parent tenancy on writes and restrict exports to authorized rows.

accounts.0001_initial creates the custom UUID user with Django permission relationships. Apply before adding application tables. No existing user data is assumed. The local Compose role is for development and test database creation only.

Phase 2 uses accounts.0003 to rename the grant model in place and accounts.0004 to label existing entries as grants and create administrative units. Apply with uv run --env-file .env backend/manage.py migrate, including sessions.0001. Back up before upgrade. Reversing 0004 would discard geography and revocation semantics.

Membership changes and unit creation lock the managing organization in a transaction. Grant and revoke events retain actor, recipient, role and time. Units retain creator and time. Unit codes are unique per organization. A unit can reference an existing parent in that organization. The creation service enforces that boundary and no reparent operation is exposed. Direct ORM writes remain trusted.

accounts.0005 adds the host operator name for provisioning and permits a null application actor for that event. Existing grants and revocations keep their actors. Apply with manage.py migrate before using the new command. Preserve audit data before any downgrade, since older schemas require a non-null actor.

Migration accounts.0006 creates indexed AccountEvent records. Apply before starting the updated session API. The verified recovery command locks the account, rechecks eligibility and commits the password hash and operator event together. Sign-in and explicit sign-out events cover the session API only. Automatic expiry and failed attempts are outside this history. Account deletion is protected while events reference the user. Agree retention and erasure handling before pilot.

registry.0001_initial adds Asset and StatusEvent tables, the PostGIS point index and per-organization code uniqueness. Run make backend or uv run backend/manage.py migrate. No assets are seeded. Reversing the schema would remove records and their history.

Phase 4 searches use the existing SRID 4326 point index. PostGIS intersects the scoped records with an inclusive rectangle or two rectangles across the date line. No migration is needed. A disconnected client cannot query the register yet. A future offline map needs licensed local tiles, storage limits, cache eviction and a policy for coordinate access after revocation. Do not prefetch external tiles or persist protected results in a service worker.

registry.0002_boundary creates a PostGIS MultiPolygon table with one boundary per administrative unit, source description, importing account and timestamp. Run make backend before using the new UI. Existing units do not acquire geometry until import. Verify data rights, source authority and reference date before accepting a file. The source description is supplied by the uploader. Do not infer official status.

registry.0003_writereceipt adds unique organization, actor and operation-key tuples. Receipts contain a fingerprint of validated input, creation time and the successful asset response including coordinates. Protect these as institutional records. Retention is currently indefinite. The [receipt review command](../deployment/backup-recovery.md#review-receipt-retention) counts rows by original creation time without selecting the stored responses. Define a retry window and approved cleanup policy before pilot. Apply with make backend before accepting keyed writes.

## Registry schema after the first three migrations

| Migration | Change | Upgrade check |
| --- | --- | --- |
| 0004 | Inspections linked to an asset and inspector | Confirm history sorts by observation time |
| 0005 | Categorized incident reports | Compare report counts per organization |
| 0006 | Incident status, revision and update history | Prior reports begin at reported, revision zero |
| 0007 | Optional flow, pressure and reference fields | Missing readings stay distinct from measured zero |
| 0008 | Work orders with optional source incidents | Confirm each linked report belongs to the same asset |
| 0009 | Current grant and assignment history | Existing orders start unassigned at revision zero |
| 0010 | Repair status, revision and updates | Existing orders start requested at repair revision zero |
| 0011 | Frozen publication summaries and decision history | Check that no download is offered before approval and that withdrawal blocks saved links |

Run `uv run backend/manage.py showmigrations accounts registry` to check the installed schema. Before a shared upgrade, rehearse it on an isolated copy. Compare record counts and permissions as well as migration status. A backwards migration that drops a column or table may discard operational history.

Keyed inspection, report, incident update and work order writes also store receipt bodies. Include those copies when planning retention. Device drafts live outside database backups.
