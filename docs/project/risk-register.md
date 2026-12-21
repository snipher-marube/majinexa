# Risk register

These are candidate responsibilities. A pilot needs named owners and escalation contacts.

| Risk | Existing measure | Remaining action | Proposed reviewer |
| --- | --- | --- | --- |
| Duplicate write after an interrupted request | Transactional operation receipts | Agree receipt lifetime and maximum retry age | Engineering |
| Lost offline data | Encrypted drafts, explicit confirmation and quota handling | Test eviction and lost-device recovery on target hardware | Device custodian |
| Key replacement strands drafts | Online access check and recheck option | Reconcile every device and rehearse key migration | Host operator |
| Location disclosure | Organization scope and optional tile configuration | Decide precision and export permissions | Data steward |
| Incorrect service report | Separate asset, inspection and incident state | Define who confirms restoration | Operations lead |
| Unassigned urgent work | Priority is visible in the list | Confirm receipt outside the app until acknowledgements exist | Maintenance lead |
| Backup proves unusable | [Measured synthetic restore](../deployment/backup-recovery.md) | Rehearse at deployment scale and agree recovery targets | Host operator |
| Premature public claims | Provisional scope and evidence register | Verify project name, licence review and external claims before promotion | Project owner |

Escalate suspected disclosure, cross-organization access or missing records before continuing a field exercise. Record the affected version and evidence without attaching sensitive payloads.
