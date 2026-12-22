# Delivery roadmap

The table summarizes the implementation sequence. See [project status](PROJECT_STATUS.md) for the current baseline, [tasks](TASKS.md) for acceptance work, and the [development journal](docs/project/development-journal.md) for historical decisions.

| Phase | Current scope | Remaining decision or delivery |
| --- | --- | --- |
| 0–1 · Discovery and foundation | Local stack, CI previews and [published handbook](https://majinexa.readthedocs.io/en/latest/) | Confirm institutional assumptions and maintain tooling |
| 2 · Access | Accounts, memberships, [active-session access checks](docs/guide/roles.md#verify-a-change-in-access), activity and recovery | Review roles and revocation with operators |
| 3–4 · Registry and mapping | Asset and status history, maps and boundary exchange | Validate categories, coordinate sharing and map licensing |
| 5 · Offline collection | Encrypted registrations, [offline inspection rounds](docs/guide/field-guide.md#prepare-an-inspection-round), [breakdown drafts](docs/guide/field-guide.md#save-a-breakdown-offline), [draft corrections](docs/guide/field-guide.md#correct-a-saved-draft), [batch uploads](docs/guide/field-guide.md#send-selected-drafts), [upload dashboard](docs/guide/field-guide.md#check-draft-uploads), [upload recovery](docs/guide/field-guide.md#collect-new-assets-offline), [receipt review](docs/deployment/backup-recovery.md#review-receipt-retention) and incremental API | Validate [device recovery](docs/deployment/backup-recovery.md#reconcile-device-drafts-before-planned-rotation), browser feed use and retention |
| 6 · Field reporting | Inspections, incidents, resolution notes and structured evidence | Validate field vocabulary and evidence rules |
| 7 · Maintenance | Work orders, assignment, repair tracking and per-order history | [Check the register](docs/guide/field-guide.md#find-an-activity), [review linked work](docs/guide/field-guide.md#check-linked-work) and agree independent verification roles |
| 8 · Dashboards | [Current service status](docs/guide/field-guide.md#check-service-status), [incident reports](docs/guide/field-guide.md#review-incident-reports), [maintenance](docs/guide/field-guide.md#review-maintenance-performance) and [area comparisons](docs/guide/field-guide.md#compare-areas) | [Institutional reporting](docs/guide/field-guide.md#generate-an-institutional-report) and [asset exports](docs/guide/field-guide.md#export-assets) available. Confirm disclosure permissions before pilot use |
| 9 · Interoperability | [v1 policy](docs/interoperability/api-policy.md) and [interactive documentation](docs/interoperability/api.md#interactive-documentation) | [WPdx assessment](docs/interoperability/wpdx.md) found gaps in visit evidence. Local [adapter rehearsal](docs/interoperability/wpdx.md#local-adapter) available. [Summary controls](docs/interoperability/api-policy.md#open-data-publication-controls) available. [Private register transfers](docs/interoperability/standards.md#portable-register-version-1) are available. [Identity federation assessed](docs/interoperability/identity.md). Retain verified local accounts. |
| 10 · Security and DPG readiness | [Handbook](docs/index.md) and [privacy review worksheet](docs/security/data-protection.md) prepared. Qualified review pending | [Responsive register](docs/development/accessibility.md#responsive-register-and-popovers) and [sign-in checks](docs/development/accessibility.md) with [Orca draft checks](docs/development/accessibility.md#check-draft-announcements-with-orca), [draft correction](docs/development/accessibility.md#draft-review-and-correction) and [linked record keyboard tests](docs/development/accessibility.md#linked-breakdowns-and-work-orders) recorded. [Image review](docs/security/dependencies.md) recorded. [Synthetic recovery and draft replay](docs/deployment/backup-recovery.md#drafts-after-a-restore) passed. [DPG assessment](docs/dpg/compliance-matrix.md) recommends deferral. [HTTPS rehearsal](docs/deployment/production.md) passed. Alpine sorting checked. [v0.1.0-alpha.1](https://github.com/snipher-marube/majinexa/releases/tag/v0.1.0-alpha.1) published. Shared login limit tested locally. Production on hold |
| 11 · Institutional pilot | Proposed discovery and pilot materials | Confirm participants, authority, support capacity and evaluation plan |

## Next maintenance decisions

1. Review the provisional active-member rule and grant removal behavior with operations leads.
2. Agree how workers acknowledge assigned work. Verify concurrent edits and organization isolation.
3. Define repair evidence and who can confirm service restoration. Keep order completion, incident resolution and asset status explicit.
4. Validate the provisional order measures with field leads before institutional use. Agree how to measure assignment time.

No dates or partner commitments are assumed. See the [pilot proposal](docs/institutional-co-design/pilot-strategy.md) for the proposed evaluation sequence.
