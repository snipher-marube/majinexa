# Implementation plan

Use the [roadmap](https://github.com/snipher-marube/majinexa/blob/main/ROADMAP.md) for sequencing. The [development journal](development-journal.md) records individual changes and tests.

## Current delivery boundary

A manager can issue an order on a registered asset and optionally reference one of its breakdowns. Membership controls who can read or create the order. Managers can assign a current grant. Managers record repair notes and members can review progress on each order.

| Proposed increment | Acceptance question |
| --- | --- |
| Operational accountability | Who verifies completed work and confirms restored service? |
| Maintenance history | Can a viewer trace a repair to the asset, report and order after membership changes? |
| Reporting | Are the start event, end event, time zone and exclusions defined for each metric? |

For each increment, verify rejected access, duplicate submissions and failed transactions before updating the bilingual workflow. Rehearse schema changes against disposable PostGIS. Keep field validation separate from automated engineering tests.
