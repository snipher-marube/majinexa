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
- [x] Verify direct Django startup from backend with python-decouple and root .env.

- [x] Initialize the uv-managed Python project.
- [x] Configure the monorepo.
- [x] Establish Django backend.
- [x] Establish React frontend.
- [x] Configure PostgreSQL and PostGIS.
- [x] Configure Docker Compose.
- [x] Configure automated testing.
- [x] Configure CI and preview artifact delivery.
- [ ] Update actions targeting Node 20 and validate in CI.
- [x] Establish project documentation and governance.
- [x] Implement health and readiness endpoints.

### Phase 2 — Institutional identity and access management
- [x] Select local accounts and operator-verified first managers without public registration.
- [x] Implement audited operator recovery and account-owner session history.
- [ ] Validate revocation and recovery policy with institutional owners.
- [ ] Validate proposed manager and viewer permissions with institutional owners.

- [x] Custom user model.
- [x] Organizations.
- [ ] Institutional roles.
- [x] Memberships.
- [ ] Role-based access control.
- [ ] Organizational data isolation.
- [ ] Audit logging.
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
- [ ] Review key rotation, local retention and device eviction before field use.
- [x] Idempotent asset registration and status changes.
- [ ] Set receipt retention and retry windows before pilot.
- [x] Incremental pull API for registration and status updates.
- [ ] Integrate pulls into the browser after local storage policy review.
- [x] Reject stale status updates and require manager review.
- [x] Bounded retries for reviewed registration uploads.
- [x] Validate offline registration drafts before saving and after decryption. Allow authorized rechecks.
- [x] Limit scoped draft counts, preserve input on storage failure and close hidden reviews.

### Phase 6 — Inspections and incident reporting

- [x] Online field inspections with paginated asset history.
- [x] Infrastructure condition assessments and findings.
- [x] Online breakdown reporting and asset history.
- [x] Incident categorization.
- [x] Incident status tracking, reopening and resolution history.
- [x] Optional flow, pressure and operator record references on inspections and incidents.

### Phase 7 — Maintenance management

- [x] Online asset work orders with optional breakdown links.
- [x] Connect register shortcuts, first-asset registration and work order links back to breakdowns.
- [ ] Maintenance assignment.
- [ ] Repair tracking.
- [ ] Maintenance history.
- [ ] Operational accountability.

### Phase 8 — Institutional dashboards

- [ ] Infrastructure functionality indicators.
- [ ] Incident reporting.
- [ ] Maintenance performance.
- [ ] Geographic summaries.
- [ ] Institutional reporting.
- [ ] CSV and GeoJSON exports.

### Phase 9 — Interoperability

- [ ] Versioned REST APIs.
- [ ] OpenAPI documentation.
- [ ] Water Point Data Exchange compatibility assessment.
- [ ] External integration adapters.
- [ ] Open data publication controls.
- [ ] Data portability.
- [ ] Institutional identity federation assessment.

### Phase 10 — Security and DPG readiness
- [x] Verify direct Django startup from backend with python-decouple and root .env.

- [x] Threat modelling.
- [x] Privacy impact assessment requirements.
- [x] Kenya Data Protection Act alignment assessment.
- [x] Accessibility assessment.
- [x] Dependency security.
- [x] Container security.
- [x] Backup and recovery.
- [x] DPG Standard compliance assessment.
- [x] Evidence register.
- [x] Production readiness review.

### Phase 11 — Pilot and institutional co-design
- [x] Verify direct Django startup from backend with python-decouple and root .env.

- [x] Pilot deployment architecture.
- [x] Institutional onboarding.
- [x] Field validation.
- [x] User training.
- [x] Stakeholder engagement framework.
- [x] Monitoring and evaluation.
- [x] Partner concept note.
- [x] Funding strategy.
- [x] Sustainability and ownership model.

Actual institutional engagements require human participation and approval. Do not fabricate interviews, partnerships, field findings or endorsements.


- [x] Provide documented Make targets for combined and separate development servers.

- [x] Verify browser login through Vite against Django with CSRF protection.
