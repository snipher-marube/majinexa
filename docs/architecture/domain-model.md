# Domain model

A membership connects a user to an organization and role. Each asset belongs to one organization and has many inspections. Incidents can lead to work orders.

Migration accounts.0002 introduces organizations, unique memberships and grant history. A manager may add a viewer or manager to their own organization through grant_membership. An audit insertion failure must roll back the grant. A host operator [provisions the first manager](../development/setup.md#first-manager). Direct ORM writes bypass service policy. Managers may revoke another membership within the same organization. Self-revocation is denied. Managers can create units and viewers can list them.

Role replacement locks the organization and atomically records revocation and a new grant. If either fails, the old membership and audit state survive. A changed role has a new membership ID, so a stale client cannot delete its replacement. Resubmitting an unchanged role preserves its ID and adds no audit events.

The registry now implements assets and status events. Classification, owner and operator are recorded on creation. Use institutional names only. An asset has one current status and a sequence of recorded changes. These are reported conditions, not automated sensor measurements. See [field register decisions](../adr/0002-field-register.md).

## Asset inspections

Each inspection belongs to one asset. The server records the authenticated manager as inspector and stamps the recording time separately from the observation time. Access follows the asset organization. The API returns the assessment without inspector identity. Inspection records are append-only through the API. A composite index orders each asset’s records by observation time and ID descending.

Good, fair, poor and critical are provisional physical condition labels. They need local definitions before field use. An inspection neither changes operating status nor creates an incident or register change event. The form is online only.

## Breakdown reports

Each incident belongs to one asset. The server records the authenticated manager as reporter and stamps the recording time separately from the observation time. Members see categorized reports without reporter identity. Incident reports share observation validation, authorization and receipt handling with inspections. They use separate tables and operation names. Neither an inspection nor an operating status change follows automatically. The six category labels are provisional. Structured evidence is described below.

## Incident lifecycle

The original report and its recording time form revision zero, including reports created before registry migration 0006. Each subsequent revision stores the new status, manager, server time and a required note. Updates are append-only through the API. The incident row and unique incident/revision history entry commit with the operation receipt under the organization and incident locks. A failed history insert rolls back the status change.

The provisional workflow allows a reported incident to enter progress or be resolved directly. In-progress incidents may be resolved. Resolved incidents may return to progress. Neither action updates the asset or generates a work order. Members can read notes, so exclude personal information. Actor identities remain server-side.

## Observation evidence

Inspections and incidents share optional flow_lpm and pressure_kpa decimal columns and a 48-character evidence_ref. Missing readings remain null. The record code is a reference to an operator-held record. Its existence and the accuracy of readings are not verified by the application. The fixed units and numeric bounds are provisional storage choices. Evidence shares the parent observation time, permissions and lifecycle.

## Maintenance work orders

An order belongs to one asset and may reference an incident on that same asset. Multiple orders may address a report, including follow-up work after resolution. A manager creates the order and the server records the creator and creation time. Organization members can view instructions and priority without creator identity. The API checks the incident against the authorized asset during the write transaction. Work orders have a separate list and do not appear in the registration and status feed.

Routine and urgent are provisional planning priorities. Assignment, notifications, repair progress and completion are separate decisions.

## Assignment and accountability

A work order holds at most one current membership grant. This provisional design allows any active member of the asset organization to receive work. Only current managers can change the grant or read assignment events. Assigning a viewer leaves their access read-only.

Each manual change increments the order’s assignment revision and stores the actor, recipient UUID, grant ID, time and reason. Clearing uses a null recipient. Organization and order locks serialize writes. The current assignment, event and optional replay receipt commit together.

Revoking a grant or replacing a role deletes the grant and clears its order links. This automatic action is recorded in membership history. It does not add a manual assignment revision. Regranting access cannot restore an old link. Account deactivation alone retains the link and marks it inactive. Consult the current order for present responsibility and the manager history for previous decisions.

## Repair history

The request date comes from the order. Each manager update advances its repair revision and stores the actor, time, assignment revision, status and note. The order summary and history change in one transaction. Reopening preserves earlier completion entries. Members see operational notes, while assignment reasons remain restricted to managers.

## Membership changes during a session

A signed-in account can hold different roles in two organizations. Check the current grant for the requested organization before serving a protected resource or replaying a write receipt. A previous successful upload grants no continuing access to its response. Membership history records the actor, recipient and role for each change. The [access verification exercise](../guide/roles.md#verify-a-change-in-access) describes the expected transitions.

Run `uv run pytest backend/registry/test_assets.py -k live_role_changes` against the local test database to reproduce the two-session scenario. This covers subsequent requests. A request already in progress and data already on a device need separate operational review.
