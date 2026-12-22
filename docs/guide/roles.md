# Roles and accounts

Start with the organization selector. A person can manage one organization and have viewer access in another. The role displayed beside the selected organization determines the available actions.

| Action | Viewer | Manager |
| --- | --- | --- |
| Read the register, map, reports, evidence and work orders | Yes | Yes |
| Generate and print an [institutional report](field-guide.md#generate-an-institutional-report) | Yes | Yes |
| Filter by coordinates and administrative area | Yes | Yes |
| [Export assets](field-guide.md#export-assets) with precise locations | No | Yes |
| [Download the organization ZIP](field-guide.md#transfer-organization-records) or an [approved summary](reports.md) | No | Yes |
| Register assets, collect drafts and change asset status | No | Yes |
| Record inspections, report incidents and update progress | No | Yes |
| Create work orders or import boundaries | No | Yes |
| Read repair notes and follow linked orders | Yes | Yes |
| See recorder IDs and assignment revisions in repair history | No | Yes |
| Record or reopen repairs | No | Yes |
| Assign work and read assignment reasons | No | Yes |
| See whether an order is assigned to you | Yes | Yes |
| Manage other members and read membership history | No | Yes |
| Review personal account activity | Own account | Own account |

Only a host operator can [record an approval or withdrawal](../interoperability/api-policy.md#open-data-publication-controls). A manager can download a summary while that approval is active.

An operator uses local management commands for [first manager provisioning](../development/setup.md#first-manager) and [account recovery](../development/setup.md#account-recovery). These operations require independent identity verification. The application has no self-registration or public account directory.

## Grant or withdraw access

1. Confirm the organization and the recipient through an approved channel. Obtain the UUID displayed in their account area. The recipient must already have an active account.
2. Open the membership controls. Grant viewer access for reading. Grant manager access only when the person needs to write records or administer membership.
3. Refresh the roster and check the role. Changing a role replaces its grant. Use the current grant when revoking access.
4. Review membership history after a change. A manager cannot revoke their own access. Revocation here leaves other organizations unchanged.

A viewer who receives map geometry can retain a copy. Revocation cannot recall information already displayed or exported. Before a device handover, reconcile drafts and sign out online. See [privacy](../security/privacy.md).

## Verify a change in access

Role changes apply to new server requests even when the affected person stays signed in. Refresh the organization list before continuing. Use this sequence with synthetic accounts in a test environment.

| Change in organization A | What the affected person can still do | What the reviewing manager should see |
| --- | --- | --- |
| Promote a viewer to manager | Register an asset and retry the same upload | Viewer grant revoked, manager grant added |
| Save the same manager role again | Continue using the same grant | No additional event |
| Change the manager back to viewer | Read the register. Uploads, including retries, CSV exports, draft keys and membership history are denied | Manager grant revoked, viewer grant added |
| Revoke the viewer grant | Continue working in organization B under its own role. The register in A is unavailable | Viewer grant revoked in A. No event in B |

If you find a discrepancy, record the organization, time and action through the approved support channel. Keep draft keys, cookies and record contents out of the report. An already prepared offline tab can still hold data. Follow the device handover procedure even after revocation.

## Decisions for institutional review

The roles above describe current software behavior. Before a pilot, ask the responsible institution to review who can grant manager access, whether viewers may see precise locations, and who can authorize a recovery or emergency revocation. Agree how to verify identity, notify affected staff and reconcile unsent drafts on a recovered device. Record decisions, exceptions, approver and review date in the private deployment record described in the [privacy worksheet](../security/data-protection.md).
