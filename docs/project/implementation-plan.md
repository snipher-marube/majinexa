# Implementation plan

Use the [roadmap](https://github.com/snipher-marube/majinexa/blob/main/ROADMAP.md) for sequencing. The [development journal](development-journal.md) records individual changes and tests.

## Current delivery boundary

A manager can issue an order on a registered asset and optionally reference one of its breakdowns. Membership controls who can read or create the order. The next increment needs to establish responsibility for the work.

| Proposed increment | Acceptance question |
| --- | --- |
| Assignment | Can a manager choose an eligible person without exposing another organization’s directory? |
| Reassignment | Can a reviewer reconstruct the prior owner and reason after a change? |
| Repair tracking | Can field staff record progress without closing unrelated records? |
| Maintenance history | Can a viewer trace a repair to the asset, report and order after membership changes? |
| Reporting | Are the start event, end event, time zone and exclusions defined for each metric? |

For each increment, verify rejected access, duplicate submissions and failed transactions before updating the bilingual workflow. Rehearse schema changes against disposable PostGIS. Keep field validation separate from automated engineering tests.
