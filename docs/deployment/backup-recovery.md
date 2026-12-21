# Backup and recovery rehearsal

This is a proposed exercise for a disposable environment. A successful restore and agreed recovery targets remain open. Do not run the restore against the working database.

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
