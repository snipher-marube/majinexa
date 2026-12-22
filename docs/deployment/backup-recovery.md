# Backup and recovery rehearsal

**Synthetic recovery passed on 22 December 2026.** A PostgreSQL 17 archive restored into both PostgreSQL 18 and a fresh PostgreSQL 17 cluster. No existing deployment or data volume was migrated. Recovery objectives and an independently witnessed restore at deployment scale remain open.

The separate [Alpine evaluation](../security/dependencies.md#alpine-evaluation) runs with `make alpine-recovery-check`. It builds a temporary candidate, checks process ownership and applies the strict image policy after rollback.

## Repeat the automated exercise

Use a Linux host with the [development prerequisites](../development/setup.md), a local Docker daemon and Compose support for the overlay. Run from the project root.

```sh
make recovery-check
```

The [rehearsal script](https://github.com/snipher-marube/majinexa/blob/main/scripts/recovery.py) reads both pinned image names from Compose. Docker may download missing images. The exercise needs no running application or personal credentials. It accepts no target database or input archive. CI runs the same command.

Each database runs in a separate disposable container with networking disabled. The data directory uses temporary memory-backed storage. Django connects through a Unix socket in a private temporary directory. The script creates synthetic accounts with fresh credentials and keeps its custom-format archive in memory. It stops each container before starting the next one.

Expect **Truncated archive rejected**, **PG18 PASS** and **PG17 PASS**. The command exits unsuccessfully on a missing table, failed check, restore error or data mismatch. Preserve the first failure, image digests and revision. Diagnose the disposable environment before retrying. Never substitute a working database.

## Measured results

Local run on 22 December 2026 with the application from commit `cf762ac` and the expanded recovery harness. The source used PostgreSQL 17.5 and PostGIS 3.5.2. The dump took **0.23 seconds** and contained **96,433 bytes**. The script prints a fresh SHA-256 checksum for each run and inspects the archive catalogue before restoring.

| Target | Provision | Restore | Verify | Snapshot age at verification |
| --- | ---: | ---: | ---: | ---: |
| PostgreSQL 18.7 and PostGIS 3.7.0 | 2.63 s | 0.40 s | 1.06 s | 4.60 s |
| PostgreSQL 17.5 and PostGIS 3.5.2 | 2.65 s | 0.49 s | 1.01 s | 8.85 s |

Images were cached. Provisioning includes container startup and empty database creation. Restore includes the checksum comparison. Verification includes data comparisons and application requests. Snapshot age starts at dump initiation, so the second age includes the first rehearsal. The small fixture and memory-backed storage make these times unsuitable for estimating a production outage.

## What was verified

- The fixture populated all 17 application models across two organizations. Both restores matched all 32 applied migration identifiers, per-model counts and serialized account and registry records.
- A viewer could find the expected point inside both a polygon and a bounding box. A write returned 403 and an unrelated organization returned 404.
- The manager password still worked. The linked incident, assignment and repair revisions survived. An unchanged keyed registration returned the original receipt without duplicating the asset.
- A one-byte truncation failed the checksum check before restore. The intact archive restored in a single transaction. The script also verified a fresh registration after each restore.
- A deliberate source write after the dump was absent from both recovered copies. Rollback uses the original archive. It cannot reconstruct changes accepted after that snapshot.

## Drafts after a restore

The exercise keeps synthetic device requests, original replies and draft keys in process memory outside the archive. Both managers use the same registration UUID in their separate organizations. One also records an inspection and a breakdown. The script then advances the breakdown and links a work order. It compares four retries with the original replies, including the earlier breakdown state. Refresh the register to see current progress after a replay.

Each restore must return the replay header, preserve record counts and reject changed payloads with 409 and mismatched draft owners with 403. Managers cannot retrieve another organization’s draft key, and the viewer cannot retrieve either key. Both original keys must match when the synthetic Django secret stays constant. The script verifies a fresh keyed registration on each restored database.

The source also accepts a keyed write after the dump. Its record and receipt are absent on both restored targets. Pause retries from affected devices until an operator reconciles the missing interval against independent records. Keep original drafts intact. A recovered database alone cannot distinguish an unsent request from a commit lost after the snapshot.

## Before moving an existing installation

The automated run creates the database role separately and skips ownership and grant restoration. Real installations need a separate inventory of roles, privileges, extensions, secrets and storage. Check the [image and volume differences](../security/dependencies.md#existing-databases) before making changes. Keep an independently protected archive and its checksum. A manager's [organization ZIP](../interoperability/standards.md#portable-register-version-1) omits account and other recovery data.

Agree how long service may be unavailable and how much recent data may be lost. Stop or account for writes during the switch. Keep the original cluster intact until the restored application passes its checks. If verification fails, stop the switch, isolate the candidate and reconcile any writes before reopening the previous service. Never start PostgreSQL 17 on a PostgreSQL 18 data directory.

## Define the recovery set

- Include PostgreSQL data, spatial objects, account and membership events, report history and write receipts.
- Record the application commit, migration list, PostgreSQL and PostGIS versions and required roles. Protect secrets separately under operator control.
- Inventory unsent device drafts separately. A database archive cannot restore browser storage. A replaced Django secret can strand encrypted drafts.

## Rehearse on synthetic data

1. Prepare two organizations with distinctive codes and at least one linked order. Record row counts by organization, an example spatial query and the migration list.
2. Take a PostgreSQL custom-format archive with an approved backup tool. Store it in restricted encrypted storage. Record the backup time, size and checksum. Inspect the archive catalogue before restoring.
3. Provision an isolated, empty database with compatible PostgreSQL and PostGIS versions. Verify its identity independently. Restore with error stopping enabled. Keep outbound connections disabled.
4. Point an isolated application at the restored database. Verify readiness, migration state, role grants, cross-organization denial, spatial results, incident revisions and order links. Compare with the pre-backup counts.
5. Record elapsed recovery time, age of the restored snapshot, discrepancies and reviewer. Agree acceptable outage and data-loss windows with the institution. Repeat after schema or hosting changes.

A failed comparison blocks a recovery claim. Preserve diagnostic evidence without copying records into tickets. Decide archive retention and disposal before processing institutional data.

## Reconcile device drafts before planned rotation

The draft endpoint uses the active Django signing secret and the original account and organization IDs. The synthetic rotation test confirms that adding the old secret to Django's fallback list still produces a different draft key after a change. Restoring the original synthetic secret reproduced the original key. That test uses disposable settings only. It does not establish a migration procedure for compromised keys.

1. Ask device custodians to identify each browser profile and site address used for collection. Include offline devices and tabs prepared before the change. A server query cannot count pending browser drafts.
2. Pause new collection for the planned cutover. Finish or cancel unsaved forms. Have each original manager reopen review for each organization. Record counts of pending, unreadable and uncertain drafts in a private checklist. Keep keys and field contents out of the checklist.
3. Check uncertain uploads against the register and the original asset history. Use the [field recovery steps](../guide/field-guide.md#collect-new-assets-offline) for unchanged retries. Confirm the destination and reopen review to verify local cleanup. An empty queue alone cannot distinguish successful upload from device storage loss.
4. Report missing devices, unreadable rows and unexplained differences to the responsible operator. Keep unresolved items in the handover record. After a planned change, close old tabs and verify a synthetic capture, reload and authorized review before resuming work.

### Evidence needed before field use

Agree who owns unresolved records, when pending drafts must be reviewed and how long devices may remain offline. The browser queue has a count limit but no age-based deletion. On each proposed device, use a disposable browser profile and synthetic records to check reload, reboot, low space and storage loss. Compare remaining drafts with confirmed server records. Record browser and OS versions and recovery outcomes. The automated missing-row test simulates one loss during review. It cannot establish eviction behavior on field hardware.

## Review receipt retention

A host operator can compare proposed cutoffs without changing records. Set `ORG_ID` to the UUID of one authorized organization. The example uses a synthetic cutoff at midnight UTC.

```sh
uv run backend/manage.py receipt_review "$ORG_ID" --cutoff 2025-01-01T03:00:00+03:00
```

Example output for three synthetic receipts

```json
{"cutoff": "2025-01-01T00:00:00+00:00", "before": 1, "at_or_after": 2}
```

The command counts all keyed writes for that organization, including online operations. It requires an explicit time offset. A receipt at the exact cutoff belongs to `at_or_after`. An unknown organization produces an error. A known organization with no receipts returns two zeros. Keep the counts with the private deployment record.

The date measures when the server first recorded a successful write. Replays leave the date unchanged. An old receipt can still protect a device retry today. The counts cannot identify which clients still need a receipt or which drafts never reached the server.

Before choosing a retry window, compare the longest expected offline interval with device reconciliation, support delays and backup recovery time. Include devices missing from the inventory. Agree how operators will handle retries after that window, including an upload accepted after the last backup. Record the decision owner, retention period and review date. No expiry or cleanup runs automatically.
