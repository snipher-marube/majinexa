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
