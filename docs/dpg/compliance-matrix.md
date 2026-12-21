# DPG Standard assessment

**Internal recommendation on 21 December 2026 — defer submission.** The reviewed software has reproducible installation and export evidence. Ownership, legal review and the handling of harmful content and harassment need further work. MajiNexa has no documented DPGA recognition.

## Scope and method

This desk review covers the public MajiNexa software at [commit 0c0b156](https://github.com/snipher-marube/majinexa/tree/0c0b1569d904d9b8a342cd430e64d16bd65a0836). It follows the [DPG Standard v1.1.6](https://github.com/DPGAlliance/dpg-standard/blob/11d578e4f894dd33ec0161fdf431e6aeb2df147d/standard.md) and the [software questions](https://github.com/DPGAlliance/dpg-standard/blob/11d578e4f894dd33ec0161fdf431e6aeb2df147d/standard-questions.md). The [Alliance defines the scope](https://www.digitalpublicgoods.net/standard) around the core product. This review excludes any particular deployment, a standalone dataset and partner services.

**Supported** means repository evidence addresses the indicator for this revision. **Partial** means evidence exists but a material question remains. **Gap** means a required claim lacks adequate evidence. These are internal judgments. No aggregate score or external determination follows from them. See the [evidence register](evidence-register.md) for source links and the [action plan](readiness.md) for proposed responsibilities.

## Indicators 1 to 8

| Indicator | Finding | Evidence and limits |
| --- | --- | --- |
| 1 · SDG relevance | **Supported** | E07, E10. Locating failed water points and linking breakdowns to repairs can help teams prioritize restoration under [SDG target 6.1](https://sdgs.un.org/goals/goal6). The register cannot establish safe water quality, affordability or population coverage. No measured impact is claimed. |
| 2 · Open licensing | **Supported** | E01. The public repository includes Apache License 2.0, [listed by OSI](https://opensource.org/license/apache-2-0). This finding covers the software licence. Third-party materials and distribution rights require a separate inventory. |
| 3 · Ownership | **Gap** | E01, E11. Governance describes review authority. Repository administration and the sample copyright line in the Apache appendix do not establish ownership. Obtain an owner-approved statement identifying rights holders and their authority over code, documentation, branding and bundled examples. |
| 4 · Platform independence | **Partial** | E02, E08, E09, E12. Django, PostgreSQL/PostGIS, React and MapLibre run locally. The coordinate grid works without an external tile provider. GitHub Actions and Read the Docs have local test and build paths. Verify mandatory dependency terms and reproduce installation outside the maintainer environment. |
| 5 · Documentation | **Supported** | E02, E03, E06. The handbook covers prerequisites, provisioning, bilingual workflows, architecture and troubleshooting. An independent operator should repeat a clean install and record any undocumented steps. |
| 6 · Data extraction | **Supported** | E04, E13. Synthetic boundary geometry can be imported and retrieved. Managers can export CSV and GeoJSON. Reviewed counts are available as JSON. Screen for identifiers and small groups before disclosure. The full organization ZIP contains private records. |
| 7 · Privacy and applicable law | **Gap** | E05. The Kenyan review worksheet identifies questions around purpose, rights, transfers and retention. Applicable jurisdictions, notices, responsibilities and evidence of adherence still need qualified review. |
| 8 · Standards and practices | **Supported** | E03, E04, E06, E13. The generated OpenAPI 3.0.3 contract validated. Tests exercise GeoJSON exchange, role checks and write replay. Accessibility evidence covers selected tasks. WPdx compatibility is partial and no conformance certification is claimed. |

## Indicator 9 — preventing harm

Each part applies. The software stores account information, accepts text and enables staff to assign work and share updates. Restricted access reduces the audience for harm but cannot eliminate it.

| Part | Finding | Evidence and limits |
| --- | --- | --- |
| 9a · Privacy and security | **Partial** | E05, E08, E09, E13. Active membership checks, scoped drafts and recovery tests address some risks. Names, precise points, notes and receipts can identify people. Resolve open image findings, retention, key rotation, lost devices and breach response. Test with representative deployments before relying on these controls. |
| 9b · Content safety | **Gap** | E05, E14. A manager can enter harmful or misleading material in findings, instructions and notes. Existing history and receipts may retain it. Define prohibited content, detection, confidential reporting, review, restriction, lawful removal and handling of copies. Rehearse a synthetic report without circulating harmful material. |
| 9c · Harassment and safeguarding | **Partial** | E11, E14. The contributor code prohibits harassment and describes private reporting. A worker may need to report the manager who assigned the work. Establish an independent escalation path, protection from retaliation, remedies and an explicit approach to minors and safeguarding. Verify the process in both languages. |

## Verification record

At the reviewed revision, the backend suite passed **60 tests** against a disposable PostgreSQL 18 instance. Schema generation with validation and warnings treated as failures succeeded. These checks exercise software behavior. They cannot determine ownership, legal compliance, user safety or field outcomes.

The [DPGA review policy](https://github.com/DPGAlliance/dpg-resources/blob/main/docs/dpg-review-policy.md) governs external decisions. Recheck the standard and questionnaire before any application.
