---
title: MajiNexa handbook
description: Learn how to register water points, follow repairs, interpret reports and run MajiNexa locally.
hide:
  - toc
  - navigation
---

<div class="atlas" markdown="1">

# MajiNexa handbook

Register a water point, trace a breakdown to its repair order and check whether service has returned.

[Start your first session](guide/first-session.md){ .md-button } [Mwongozo wa Kiswahili](guide/kiswahili.md){ lang=sw }

</div>

**Development preview.** Use synthetic records. The [scope guide](project/mvp-scope.md) explains what works today and what still needs field verification.

<div class="routes" markdown="1">

<section markdown="1">

## Field teams

[Register a borehole](guide/field-guide.md#register-an-asset)<br>
[Collect drafts offline](guide/field-guide.md#collect-new-assets-offline)<br>
[Report a breakdown](guide/field-guide.md#report-a-breakdown)

</section>
<section markdown="1">

## Managers

[Grant access](guide/roles.md#grant-or-withdraw-access)<br>
[Follow a repair](guide/field-guide.md#check-linked-work)<br>
[Choose a report or export](guide/reports.md)

</section>
<section markdown="1">

## Developers

[Run the application](development/setup.md)<br>
[Make your first API request](interoperability/first-request.md)<br>
[Explore the architecture](architecture/overview.md)

</section>
<section markdown="1">

## Operators

[Check service health](deployment/operations.md)<br>
[Recover an account](development/setup.md#account-recovery)<br>
[Rehearse database recovery](deployment/backup-recovery.md)<br>
[Publish on Read the Docs](deployment/read-the-docs.md)

</section>
</div>

[Browse all tasks](guide/tasks.md){ #start-with-your-task }

## Read the register { #follow-a-record }

A pump can deliver water even when an inspector rates its condition as poor. A completed repair also needs a separate service check. Use the [status guide](guide/glossary.md) to decide what to update.

[![Desktop register showing synthetic assets and their service status](guide/images/register-desktop.png)](guide/field-guide.md#find-an-activity)

[Phone layout](guide/images/register-mobile.png) · [Practice files](guide/examples.md) · [Keyboard navigation](development/accessibility.md)

## What works offline?

An authorized manager can prepare a tab online and collect **new asset registrations**, [breakdown drafts](guide/field-guide.md#save-a-breakdown-offline) or [inspection rounds for selected assets](guide/field-guide.md#prepare-an-inspection-round) without connectivity. The device stores encrypted drafts until the manager reviews and sends them. Access to existing records, maps, inspection history, reports and work orders requires a live connection.

For the full implementation sequence, see the [delivery plan](project/implementation-plan.md). The [development journal](project/development-journal.md) records historical outcomes, including decisions later superseded.

## Before a pilot

MajiNexa has no approved production deployment or verified institutional pilot.

- [Identify data protection risks](security/data-protection.md)
- [Review deployment requirements](deployment/production.md)
- [Review the DPG Standard assessment](dpg/compliance-matrix.md)
- [Check the evidence register](dpg/evidence-register.md)
