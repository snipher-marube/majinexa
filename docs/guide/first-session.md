# Your first session

Follow one training borehole from registration to a repair request. By the end, you should be able to find the same asset in the register, its breakdown history and the list of work orders.

[Maelekezo kwa Kiswahili](kiswahili.md#kutoka-usajili-hadi-agizo-la-kazi){ lang=sw }

## Choose your starting point

| Your situation | First action |
| --- | --- |
| You have an account | Open the address provided by your operator, sign in and check the organization and role |
| You are setting up a new instance | Follow [first run](../development/setup.md#first-run), then [create the first manager](../development/setup.md#first-manager) in a separate terminal |
| You can only see this handbook | Inspect the [sample files](examples.md) and screenshots. Read the Docs hosts documentation only |

A fresh installation has no shared demo password. An operator provisions accounts. A manager can [grant access](roles.md#grant-or-withdraw-access) to an existing account. If you have viewer access, follow an existing sample record instead of creating one.

## Register a training asset

Use a disposable organization. The exercise writes persistent records. In **Water assets**, choose **Breakdowns**. An empty register opens the asset form. If records already exist, use [Register an asset](field-guide.md#register-an-asset) first.

| Field | Training value |
| --- | --- |
| Name and code | Training borehole · `BH-TRAIN-01` |
| Type and service status | Borehole · Limited service |
| Owner and operator | Example County · Training Team |
| Latitude | `-1.29` |
| Longitude | `36.81` |

Select **Register asset**. If the code already exists, open the existing training record or choose a new code. Check the [service status](field-guide.md#check-service-status) and look for your borehole under **Limited service**.

## Link a breakdown to work

1. Open the borehole and choose **Breakdown reports**. Select a past observation time and **Leak or burst**. Enter “Split pipe near outlet” and choose **Report breakdown**.
2. Under that report, choose **Plan work for this report**. Check the report number before saving. Select **Urgent**, enter “Inspect the pipe and replace the damaged section” and create the work order.
3. Follow the report number on the order. Confirm the description, then select **View linked work orders**. The saved order should appear under the same report.

If you see no matching orders, check the report number and clear any other filters. A standalone order can belong to the same asset without linking to this report.

## Check the result

The asset still shows **Limited service**. A repair request records intended work. A manager can now [assign the order](field-guide.md#assign-a-work-order) and [record progress](field-guide.md#record-a-repair). Use the [status guide](glossary.md) before changing any other record.

When finished, reconcile any [device drafts](field-guide.md#collect-new-assets-offline), sign out and verify that the sign-in form returns. For a second exercise, [compare two areas](field-guide.md#compare-areas) or [generate a report](reports.md).
