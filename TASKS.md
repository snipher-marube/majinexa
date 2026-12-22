# Engineering backlog

### Phase 0 — Discovery and architecture

- [x] Inspect the development environment.
- [x] Verify uv, pnpm, Git and Docker.
- [x] Evaluate technology compatibility.
- [x] Define project scope.
- [x] Establish architecture.
- [x] Identify existing water-sector platforms requiring investigation.
- [x] Document institutional assumptions.
- [x] Establish the DPG readiness framework.

### Phase 1 — Engineering foundation

- [x] Provide Make targets for combined and separate servers and handbook preview.
- [x] Verify browser login through Vite against Django with CSRF protection.
- [x] Publish local field, engineering, operations and evaluation guides in the repository.
- [x] Configure a strict Read the Docs HTML build and validate the versioned preview.
- [x] Confirm the [public documentation address](https://majinexa.readthedocs.io/en/latest/) after the first hosted build.
- [x] Verify direct Django startup from backend with python-decouple and root .env.

- [x] Initialize the uv-managed Python project.
- [x] Configure the monorepo.
- [x] Establish Django backend.
- [x] Establish React frontend.
- [x] Configure PostgreSQL and PostGIS.
- [x] Configure Docker Compose.
- [x] Configure automated testing.
- [x] Configure CI and preview artifact delivery.
- [x] Update actions targeting Node 20 and validate in [Foundation](https://github.com/snipher-marube/majinexa/actions/runs/50892747375).
- [x] Establish project documentation and governance.
- [x] Implement health and readiness endpoints.

### Phase 2 — Institutional identity and access management
- [x] Select local accounts and operator-verified first managers without public registration.
- [x] Implement audited operator recovery and account-owner session history.
- [ ] Validate revocation and recovery policy with institutional owners.
- [ ] Validate proposed manager and viewer permissions with institutional owners.

- [x] Custom user model.
- [x] Organizations.
- [x] Implement provisional manager and viewer roles per organization.
- [x] Memberships.
- [x] Enforce role-based access control on current grants, including draft keys and receipt replay.
- [x] Verify organizational data isolation across promotion, demotion and revocation in an active session.
- [x] Verify membership audit logging for role changes, actor, recipient and unchanged grants.
- [x] Audit grants and revocations and record unit creators.
- [x] Enforce scoped organization and geography reads and manager-only creation.
- [x] Implement session inspection, sign-in, logout, initial provisioning and manager history.
- [x] Add membership administration for existing organizations.
- [x] Configurable administrative geography.

### Phase 3 — Water infrastructure registry
- [ ] Validate provisional categories, status vocabulary and coordinate disclosure with institutions.

- [x] Water infrastructure classification.
- [x] Water asset registration.
- [x] Unique asset identifiers.
- [x] Operational status.
- [x] Ownership and management information.
- [x] Geospatial coordinates.
- [x] Asset history.
- [x] Data validation.

### Phase 4 — Geospatial services

- [x] MapLibre integration.
- [x] Water infrastructure mapping.
- [x] Spatial queries.
- [x] Administrative boundaries.
- [x] GeoJSON import and export for administrative boundaries.
- [x] Accessible non-map alternatives.
- [x] Estimate offline mapping feasibility with synthetic tile budgets.
- [ ] Validate pack size and eviction on pilot hardware before enabling tile downloads.

### Phase 5 — Offline synchronization

- [x] Progressive Web App shell and production offline checks.
- [x] Store the language preference in IndexedDB.
- [x] IndexedDB storage for encrypted registration drafts.
- [x] Offline collection of new assets in a prepared tab.
- [x] Persistent registration queue with explicit review and retry.
- [x] Rehearse signing secret changes and simulated loss of a reviewed draft. Document reconciliation limits.
- [ ] Review key rotation, local retention and device eviction before field use.
- [x] Idempotent asset registration and status changes.
- [x] Count receipts by organization and cutoff without exposing payloads. Verify delayed replay preserves receipt age.
- [ ] Set receipt retention and retry windows before pilot.
- [x] Incremental pull API for registration and status updates.
- [ ] Integrate pulls into the browser after local storage policy review.
- [x] Reject stale status updates and require manager review.
- [x] Stop a reviewed upload and recover after device cleanup failure using the original operation ID.
- [x] Bounded retries for reviewed registration uploads.
- [x] Validate offline registration drafts before saving and after decryption. Allow authorized rechecks.
- [x] Edit and validate encrypted registrations, inspections and breakdowns before upload. Lock uncertain submissions for unchanged replay.
- [x] Send selected drafts sequentially with per-record outcomes and cancellation.
- [x] Show current review upload counts and a filter for drafts needing attention.
- [x] Limit scoped draft counts, preserve input on storage failure and close hidden reviews.

### Phase 6 — Inspections and incident reporting

- [x] Prepare multiple inspection stops across pages and protect unsaved edits during offline switches.
- [x] Prepare one selected asset for encrypted offline inspections and owner-checked manual replay.
- [x] Online field inspections with paginated asset history.
- [x] Infrastructure condition assessments and findings.
- [x] Save new breakdowns during prepared offline visits and verify owner-checked manual replay.
- [x] Online breakdown reporting and asset history.
- [x] Incident categorization.
- [x] Incident status tracking, reopening and resolution history.
- [x] Optional flow, pressure and operator record references on inspections and incidents.

### Phase 7 — Maintenance management

- [x] Online asset work orders with optional breakdown links.
- [x] Connect register shortcuts, first-asset registration and work order links back to breakdowns.
- [x] Manager assignment, reassignment, clearing and restricted history.
- [x] Repair tracking.
- [x] Maintenance history per work order.
- [x] Operational accountability through manager-only repair attribution and assignment revisions.

- [x] Review register usability on desktop and phones before dashboards.

### Phase 8 — Institutional dashboards

- [x] Infrastructure functionality indicators with links to matching records.
- [x] Incident reporting by current status with links to matching assets and breakdowns.
- [x] Maintenance performance with current workload, completion share and mean elapsed time.
- [x] Geographic summaries by administrative boundary with links to matching records.
- [x] Institutional reporting for an inclusive UTC period and selected organization or area.
- [x] CSV and GeoJSON exports of filtered asset records for managers.

### Phase 9 — Interoperability

- [x] Versioned REST endpoints under /api/v1/.
- [x] Generate and validate the OpenAPI schema in CI.
- [x] Define [external API compatibility and publication policy](docs/interoperability/api-policy.md).
- [x] [Water Point Data Exchange compatibility assessment](docs/interoperability/wpdx.md).
- [x] [Signed-in Swagger UI, ReDoc and downloadable OpenAPI](docs/interoperability/api.md#interactive-documentation).
- [x] [Local WPdx adapter for synthetic visits](docs/interoperability/wpdx.md#local-adapter).
- [ ] Partner delivery pending evidence and owner approval.
- [x] [Open data publication controls for organization summaries](docs/interoperability/api-policy.md#open-data-publication-controls).
- [x] [Data portability via a private register ZIP](docs/interoperability/standards.md#portable-register-version-1).
- [x] [Institutional identity federation assessment](docs/interoperability/identity.md).

### Phase 10 — Security and DPG readiness
- [x] Publish a branded handbook preview with onboarding, technical references and automated link checks.

- [x] Document the initial threat model and candidate evidence register.
- [x] Prepare the [Kenyan privacy and DPIA review worksheet](docs/security/data-protection.md) and synthetic exercises.
- [ ] Review privacy impact assessment needs and Kenyan data protection obligations with qualified reviewers.
- [x] [Keyboard, Orca and bilingual sign-in checks at 320 pixels](docs/development/accessibility.md).
- [x] Verify linked breakdown and work order keyboard navigation in English and Kiswahili at 320 pixels.
- [x] Verify draft review, repeated validation and save confirmation by keyboard in English and Kiswahili at 320 pixels.
- [x] Rehearse registration draft correction with Orca speech output in English and Kiswahili on an isolated Linux desktop.
- [x] Check register width, popover placement and keyboard focus in both languages from 280 to 2560 CSS pixels in Chromium.
- [ ] Complete physical device and assistive technology testing across field workflows.
- [x] [Review dependency and container risks](docs/security/dependencies.md) beyond the generated inventory.
- [x] Add a separate high and critical database image release check with CI policy tests.
- [x] Build and scan a separate Alpine candidate and verify non-root operation and synthetic recovery.
- [x] Compare synthetic sorting, lowercase conversion and required extensions on both restore targets.
- [x] Package checksummed alpha artifacts and provide an owner-triggered draft workflow.
- [x] Publish [v0.1.0-alpha.1](https://github.com/snipher-marube/majinexa/releases/tag/v0.1.0-alpha.1) with owner approval and verify all eight assets.
- [x] Test a shared login limit across two Nginx workers.
- [ ] Validate login limits on the intended network, including shared addresses.
- [ ] Remediate remaining container findings and verify migration from existing volumes.
- [x] [Rehearse backup and recovery with measured results](docs/deployment/backup-recovery.md#measured-results).
- [x] Verify scoped draft keys, all three draft types and post-snapshot receipt loss in synthetic PostgreSQL recovery and rollback.
- [ ] Validate deployment-scale restoration with an independent operator and agreed recovery targets.
- [x] [Assess the core software against DPG Standard v1.1.6](docs/dpg/compliance-matrix.md).
- [ ] Resolve ownership, privacy, content safety and safeguarding gaps before considering submission.
- [x] Review production readiness and rehearse the HTTPS application path.
- [ ] Resolve remaining [release blockers](docs/deployment/production.md) and obtain approval.

### Phase 11 — Pilot and institutional co-design

- [x] Draft the engagement framework, pilot strategy, concept note and sustainability questions.
- [ ] Agree pilot architecture, scope and data permissions with an authorized institution.
- [ ] Complete institutional onboarding and training.
- [ ] Conduct field validation and record measured outcomes.
- [ ] Agree monitoring, funding, support ownership and handover arrangements.

Draft plans do not establish institutional participation. Record approvals and evidence before marking field activities complete.
