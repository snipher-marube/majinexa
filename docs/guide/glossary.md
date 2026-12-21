# Terms and statuses

## Which record should change?

Suppose a pump delivers less water than usual. A visit finds a leak. The team replaces a seal, but nobody has tested the flow yet. The following records can all be accurate at the same time.

| Record | Example value | What the value tells you |
| --- | --- | --- |
| [Asset](field-guide.md#check-service-status) | Limited service | Last reported operating state |
| [Inspection](field-guide.md#field-inspections) | Poor | Physical condition observed during a visit |
| [Breakdown](field-guide.md#track-a-breakdown) | In progress | The reported problem still needs follow-up |
| [Order](field-guide.md#record-a-repair) | Completed | A manager recorded the requested work as finished |

After a service check, record the observed outcome. Resolve the incident when confirmed and update the asset separately if service changed. If more work is required, reopen the order and explain why. Earlier entries remain in the history.

## Interface labels and API values

| Record | Labels and stored values |
| --- | --- |
| Asset service | Operational `working`, Limited service `limited`, Out of service `down`, Unknown `unknown` |
| Physical condition | Good `good`, Fair `fair`, Poor `poor`, Critical `critical` |
| Incident | Reported `reported`, In progress `in_progress`, Resolved `resolved` |
| Repair | Requested `requested`, In progress `in_progress`, Blocked `blocked`, Completed `completed` |

Unknown means there is no confirmed service state. Keep a missing measurement separate from a reading of zero. The [exchange conventions](../interoperability/standards.md) explain units and coordinate order.

## Identifiers and time

**Organization** determines which records and membership grants apply. Verify the selected organization before reading totals or downloading files.

**Asset code** is a local label such as `BH-TRAIN-01`. Other organizations may reuse it. API routes use the asset's UUID.

**Membership** gives a user a role in an organization. **Assignment** connects an order to a membership. A viewer assigned work still has [viewer permissions](roles.md).

**Revision** identifies a position in an update history. On a conflict, read the newest entry before deciding whether to submit again.

**Observation time** describes a field visit. **Recording time** is when the server saved the record. [Activity reports](reports.md) count events by their recording or creation times in UTC.
