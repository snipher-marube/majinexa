# Data protection review

**Status — awaiting qualified review.** Use synthetic records while preparing the Kenyan deployment assessment. This worksheet records engineering findings and decisions still needed. It does not establish compliance or authorize a pilot. No institution, controller, hosting region or retention period has been confirmed here.

## Decide whether an impact assessment is required

A water point can identify a household when combined with ownership details or visit notes. An employee may be identifiable from a work history even without a name. Evaluate the ability to identify people in the proposed setting, including information held by recipients.

Under [Kenya’s Data Protection Act 2019, section 31](https://odpc.go.ke/wp-content/uploads/2024/02/TheDataProtectionAct__No24of2019.pdf#page=21), processing likely to create high risk requires a data protection impact assessment (DPIA) before it begins. Section 31(5) specifies submission of DPIA reports 60 days before processing. Review prior consultation with the Data Commissioner under section 31(3) if the assessment indicates high risk. Have a qualified reviewer verify current requirements, filing route and dates before scheduling collection.

Check **every** category in [General Regulations 2021, regulation 49](https://www.dha.go.ke/uploads/The_Data_Protection_Data_Protection_General_Regulations_2021_4c3dc09828.pdf#page=26). Record yes, no or unknown with evidence. These questions highlight deployment uncertainties.

| Ask the institution | Why the answer matters |
| --- | --- |
| Can owner fields or notes contain property details, sensitive information or information about children or vulnerable groups? | Review field necessity and sensitive data restrictions. Try institutional codes instead of names |
| How many people, sites, visits and years of activity are covered? Will a supervisor monitor people or rank staff? | Assess scale, monitoring and consequential decisions separately. A map of assets alone does not establish surveillance |
| Will a recipient combine these records with household, staffing or service eligibility files collected elsewhere for another purpose? | Review linkage, purpose changes and identification risk before transfer |
| Can someone challenge a record, receive a correction or exercise rights after an export? | Test the full process including copies and any effect on access to services |

**The current evidence cannot rule out high risk.** Resolve unknowns with the proposed controller. If a DPIA is required, describe the processing and purpose, assess necessity and proportionality, identify harms to people, compare alternatives and record safeguards, residual risks and accountable decisions. Revisit the assessment when purposes, technology, scale or recipients change.

## Trace the records

| Purpose and people affected | Copies to check | Exposure and proposed control |
| --- | --- | --- |
| Verify operators and institutional staff | Local accounts, memberships, grant events, recovery records and backups | Historic identifiers survive role changes. Limit review access and justify each retention interval |
| Locate assets near homes | PostGIS points, owner and operator fields, boundary files, bounding boxes in logs, optional tile provider | Precise locations may reveal a household. Compare a coarser location and keep the [coordinate grid](privacy.md) unless a provider is approved |
| Record field observations and assign repairs | Findings, evidence references, work instructions, assignment history, update notes and write receipts | Notes may identify residents or staff. Try neutral references and prohibit unnecessary contact details |
| Resume interrupted registration, inspection or breakdown reporting | Encrypted drafts in the browser profile, device copies and server receipts after sync | A lost or shared device can expose pending entries. Rehearse [device handover](privacy.md#before-device-handover) |
| Report and transfer records | Printed reports, precise CSV and GeoJSON, [organization ZIP](../interoperability/standards.md#portable-register-version-1), recipient storage | ZIP files include unencrypted free text. Verify recipients, encrypted transfer, deletion and corrections |
| Release status totals | Frozen snapshots, downloaded JSON, attribution and private approval history | Compare successive versions for small groups. [Withdrawal](../interoperability/api-policy.md#withdraw-a-version) blocks future downloads but cannot recall copies |

For each row, add the collecting party, individual categories, fields, purpose, lawful basis, permitted roles, recipients, storage country, retention trigger and period, deletion or restriction method, responsible person and review date to a **private** deployment record. Include processors, logs and restored backups. No automatic retention schedule is assumed.

## Kenyan obligations to verify

Use the [Data Protection Act](https://odpc.go.ke/wp-content/uploads/2024/02/TheDataProtectionAct__No24of2019.pdf) and [General Regulations](https://www.dha.go.ke/uploads/The_Data_Protection_Data_Protection_General_Regulations_2021_4c3dc09828.pdf) as starting points. Record the current instruments and applicable sector rules used by the reviewer.

| Review area | Evidence to request |
| --- | --- |
| Responsibility and registration, sections 18–24 | Identify who decides purposes and means, who acts on instructions, registration status or exemption rationale, and the privacy contact |
| Collection and use, sections 25–33 | Purpose-specific lawful basis, understandable notices, minimized fields, and any safeguards required for children |
| Individual rights, sections 26, 38 and 40 | Verified request channel, applicable deadlines, access, objection, portability, correction, erasure and reasons for any limits |
| Retention and security, sections 39–43 | Approved schedule, processor agreements, access review, backup handling, breach escalation and rehearsal evidence |
| Sensitive data and overseas transfers, sections 44–50 | Classification, storage and support locations, transfer conditions, safeguards and any local processing obligations |

## Rehearse with synthetic records

1. **Individual request.** Put a fictional reference in one inspection alongside another person's fictional information. Verify the requester, find related copies and prepare a scoped response. Exclude other people's data. Never send the entire organization ZIP to answer an individual request. Record how corrections reach recipients and what happens to protected history.
2. **Access removal.** Revoke a test manager's membership and retry a saved archive link. Expect denial. Account separately for earlier downloads and offline drafts. Record which copies cannot be recalled.
3. **Wrong recipient.** Simulate an export sent outside the intended organization. Stop further sharing, contain access, record awareness time and affected categories, preserve evidence privately and alert the responsible institution immediately. Avoid copying the payload into tickets.

For the incident exercise, apply [section 43](https://odpc.go.ke/wp-content/uploads/2024/02/TheDataProtectionAct__No24of2019.pdf#page=29). A processor must notify the controller without delay and where reasonably practicable within 48 hours of awareness. For unauthorized access or acquisition with a real risk of harm, the controller must notify the Data Commissioner without delay and within 72 hours of awareness. Review the requirement for written communication to affected people within a reasonably practical period and any applicable exceptions. Record the decision, timing and reasons for delay.

## Record the decision privately

Keep a dated record of deployment scope, revision, controller representative, qualified reviewer, evidence references, outstanding risks, mitigation owners, deadlines, DPIA decision and rationale, consultation or filing references, and next review trigger. Record any stop decision and conditions for reconsideration. Publish only a redacted status in the [evidence register](../dpg/evidence-register.md). Review the [threat model](threat-model.md) alongside this worksheet.
