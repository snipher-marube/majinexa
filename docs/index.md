# MajiNexa handbook

MajiNexa helps a water team answer three questions. Which assets are operating? What did the last inspection find? What work has been requested?

**Development preview · December 2026** — The register, reports and work orders are available for local evaluation with synthetic records. Managers can assign work to active members. Members can review repair history and managers can update progress. The project has yet to validate operations with an institution.

[Publish this handbook on Read the Docs](deployment/read-the-docs.md) · [Local preview](development/engineering-standards.md)

## Start with your task

| I want to… | Start here | Then check |
| --- | --- | --- |
| Try the app for the first time | [Install and sign in](development/setup.md) | [Practice with a sample borehole](guide/field-guide.md) |
| Assess institutional sign-in | [Federation decision](interoperability/identity.md) | [Pilot checks](interoperability/identity.md#pilot-acceptance-checks) |
| Prepare a privacy review | [DPIA screening](security/data-protection.md) | [Synthetic exercises](security/data-protection.md#rehearse-with-synthetic-records) |
| Check dependency risks | [Container review](security/dependencies.md) | [Repeat the checks](security/dependencies.md#repeat-the-checks) |
| Navigate by keyboard | [Skip link and sign-in](development/accessibility.md) | [Device checks](development/accessibility.md#repeat-and-extend) |
| Use the register in Kiswahili | [Mwongozo wa matumizi](guide/kiswahili.md) | [Roles and accounts](guide/roles.md) |
| Download asset points | [Export assets](guide/field-guide.md#export-assets) | [CSV and GeoJSON formats](interoperability/api.md#asset-exports) |
| Print an activity report | [Institutional report](guide/field-guide.md#generate-an-institutional-report) | [Period definitions](interoperability/api.md#institutional-report) |
| Compare areas | [Compare service by boundary](guide/field-guide.md#compare-areas) | [Boundary counts](interoperability/api.md#administrative-boundary-exchange) |
| Check functionality | [Service status dashboard](guide/field-guide.md#check-service-status) | [Count definitions](interoperability/api.md#service-status-counts) |
| Review incidents | [Find matching breakdowns](guide/field-guide.md#review-incident-reports) | [Report counts](interoperability/api.md#incident-counts) |
| Review maintenance | [Find matching orders](guide/field-guide.md#review-maintenance-performance) | [Performance measures](interoperability/api.md#maintenance-performance) |
| Check a repair | [Follow linked orders](guide/field-guide.md#check-linked-work) | [Review role permissions](guide/roles.md) |
| Work without a connection | [Prepare field mode](guide/field-guide.md#collect-new-assets-offline) | [Protect unsent drafts](architecture/offline-first.md#device-limits) |
| Recover an account | [Operator verification](development/setup.md#account-recovery) | [Privacy and shared devices](security/privacy.md) |
| Assess WPdx exchange | [Compatibility and gaps](interoperability/wpdx.md) | [Field crosswalk](examples/wpdx-crosswalk.csv) |
| Explore endpoints | [Swagger UI and ReDoc](interoperability/api.md#interactive-documentation) | [Generate OpenAPI locally](interoperability/api.md#generate-the-contract) |
| Review an API change | [Compatibility and publication](interoperability/api-policy.md) | [Exchange planning](interoperability/integration-strategy.md) |
| Develop or integrate | [Architecture](architecture/overview.md) | [API reference](interoperability/api.md) and [tests](development/testing.md) |
| Operate a development instance | [Service checks](deployment/operations.md) | [Troubleshooting](development/troubleshooting.md) and [recovery rehearsal](deployment/backup-recovery.md) |
| Evaluate a potential pilot | [Scope](project/mvp-scope.md) | [Risks](project/risk-register.md) and [pilot proposal](institutional-co-design/pilot-strategy.md) |

## Follow a record

```mermaid
flowchart LR
    A[Water asset] --> S[Service status history]
    A --> I[Inspection and condition]
    A --> B[Breakdown report]
    B --> H[Progress and resolution notes]
    B -->|Optional link| W[Work order]
    W --> M[Assignment history]
    A -->|Standalone request| W
```

An asset can still supply water while its physical condition is poor. Changing an incident to resolved leaves the service status unchanged. A work order records a request. It provides no proof that a repair was completed.

## What works offline?

An authorized manager can prepare a tab online and collect **new asset registrations** without connectivity. The device stores encrypted drafts until the manager reviews and sends them. Access to existing records, maps, inspections, reports and work orders requires a live connection.

For the full implementation sequence, see the [delivery plan](project/implementation-plan.md). The [development journal](project/development-journal.md) records historical outcomes, including decisions later superseded.
