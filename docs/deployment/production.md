# Production readiness review

**Current state — local development and CI preview.** There is no approved production environment or release procedure in this repository.

| Review area | Evidence to obtain before release |
| --- | --- |
| Runtime | Reproducible release artifact, application server configuration, restricted hosts and verified TLS proxy behavior |
| Identity | Named provisioning operators, tested account recovery, review of inactive grants and shared-device handling |
| Database | Restricted runtime role, migration rehearsal, capacity plan and a timed isolated restore |
| Browser | Session and CSRF tests under the final origin, service worker upgrade test, draft reconciliation and device-loss plan |
| Information governance | Documented purposes, coordinate access, retention decisions, incident reporting route and responsible reviewers |
| Operations | Named support cover, health monitoring, release approval, rollback rehearsal and escalation contacts |

## Release decision

Record the candidate commit and the reviewer for each item. A successful CI run establishes checks on that commit. It cannot establish field readiness, restore performance or institutional approval. Before a rollback, reconcile schema compatibility, outstanding device drafts and writes accepted since the previous release. See [operations](operations.md).
