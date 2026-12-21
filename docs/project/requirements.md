# Workflow acceptance criteria

Use synthetic records in two organizations. These checks describe implemented behavior unless marked as a proposal.

| Scenario | Expected result | Check |
| --- | --- | --- |
| A viewer attempts a write | No mutation is accepted | Django access tests and viewer browser controls |
| A manager opens an empty register | An activity shortcut starts registration and continues into that activity | Chromium register scenario |
| Another user edits the same status | A stale submission receives 409 and requires review | Registry tests and register scenario |
| A prepared field tab loses coverage | A saved registration remains encrypted after reload | Production PWA tests |
| A draft upload loses its response | Retrying the same operation cannot create a second asset | Receipt and offline queue tests |
| A manager links an order to an unrelated incident | Creation is rejected even when the manager can see both assets | Registry work order tests |

## Proposed field requirements

Evaluate whether staff need to capture inspections offline, when evidence should be mandatory, and how assigned workers acknowledge a task. A future offline inspection must survive restart, preserve the observation time and require fresh authorization before submission. Validate these needs through [discovery](../institutional-co-design/discovery.md).
