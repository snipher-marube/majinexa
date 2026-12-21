# Operational checks

Use the checks below for a local instance. Replace port 5173 if you selected another frontend port.

```sh
docker compose ps
curl -fsS http://127.0.0.1:8000/api/v1/health/
curl -fsS http://127.0.0.1:8000/api/v1/ready/
curl -fsS http://127.0.0.1:5173/api/v1/ready/
uv run backend/manage.py showmigrations accounts registry
```

| Result | Interpretation | Next check |
| --- | --- | --- |
| Health cannot connect | The Django process is unavailable at this address | Check terminal output and port |
| Health ok, readiness 503 | The PostGIS query failed | Check database health, credentials, capacity and port |
| Django ready, proxy fails | The frontend cannot reach its API target | Compare BACKEND_PORT in both terminals |
| Both ready, register fails | Probes do not exercise membership or application tables | Check migrations, selected organization and session |

## Before a database change

Review the [restore results](backup-recovery.md#measured-results) and repeat `make recovery-check` with the pinned images. Back up the actual installation separately through the approved operator process. Preserve the original volume and account for unsent drafts.

## After a change

Use an isolated synthetic organization to check manager sign-in, viewer write denial, one report and its linked order. Check that signing out removes access. Never use a real incident as a test fixture.

Record the affected time window, version, symptom, affected functions, mitigation and recovery check. Exclude credentials, report text and exact asset coordinates from tickets. Preserve drafts during client faults. Escalate suspected unauthorized access privately.
