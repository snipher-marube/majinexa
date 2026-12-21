# Reports and downloads

Start with the question you need to answer. A selected area changes some totals. It does not limit every file.

| Question | Where to look | Coverage |
| --- | --- | --- |
| Which assets currently report limited service? | [Service status](field-guide.md#check-service-status) | Current geography across all pages |
| Which area needs a closer look? | [Compare areas](field-guide.md#compare-areas) | Each boundary independently. Shared points may count twice across rows |
| What work was logged this month? | [Institutional report](field-guide.md#generate-an-institutional-report) | Selected UTC dates and optional boundary |
| Which repairs are still blocked? | [Maintenance](field-guide.md#review-maintenance-performance) | Current order states in the chosen scope |
| Which matching points should I map? | [CSV or GeoJSON](field-guide.md#export-assets) | All matching pages, including precise locations |
| Which records should I hand over? | [Private ZIP](field-guide.md#transfer-organization-records) | Whole organization, including operational notes |
| Which totals were approved for release? | [Approved summary](../interoperability/api-policy.md#open-data-publication-controls) | Frozen organization counts under a recorded decision |

Managers and viewers can read dashboards and print institutional reports. Register files, the ZIP and approved summaries require manager access. A host operator records the approval and withdrawal decisions.

## Why totals can differ

Imagine one order created on 31 January, completed on 2 February and reopened on 3 February. With no other orders, January shows one order created. February shows one completion. The current order is in progress. Counting completions in the period and counting orders currently completed answer different questions.

For a second check, select a service filter and generate an institutional report. Verify the **Coverage** field. The report uses its own dates and area. Coordinate and service filters do not apply. Compare the [sample PDF](../examples/institutional-report.pdf) with the [API definition](../interoperability/api.md#institutional-report).

## Before sending a file

Confirm the organization, scope, date and intended recipient. Check precise points and notes for identifying details. A private transfer archive is unencrypted and is unsuitable for responding to a single person's data request. Read the [privacy worksheet](../security/data-protection.md) and [device precautions](../security/privacy.md).
