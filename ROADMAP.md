# Roadmap

Discovery baseline documented. Local foundation validated, hosted CI verified on main. Organization and geography access tested locally. Local sign-in and operator onboarding implemented on a feature branch. Later stages depend on verified isolation and stakeholder review.

### Phase 0 — Discovery and architecture

- Inspect the development environment.
- Verify uv, pnpm, Git and Docker.
- Evaluate technology compatibility.
- Define project scope.
- Establish architecture.
- Identify existing water-sector platforms requiring investigation.
- Document institutional assumptions.
- Establish the DPG readiness framework.

### Phase 1 — Engineering foundation

- Initialize the uv-managed Python project.
- Configure the monorepo.
- Establish Django backend.
- Establish React frontend.
- Configure PostgreSQL and PostGIS.
- Configure Docker Compose.
- Configure automated testing.
- Configure CI/CD.
- Establish project documentation and governance.
- Implement health and readiness endpoints.

### Phase 2 — Institutional identity and access management

- Custom user model.
- Organizations.
- Institutional roles.
- Memberships.
- Role-based access control.
- Organizational data isolation.
- Audit logging.
- Configurable administrative geography.

### Phase 3 — Water infrastructure registry

- Water infrastructure classification.
- Water asset registration.
- Unique asset identifiers.
- Operational status.
- Ownership and management information.
- Geospatial coordinates.
- Asset history.
- Data validation.

### Phase 4 — Geospatial services

- MapLibre integration.
- Water infrastructure mapping.
- Spatial queries.
- Administrative boundaries.
- GeoJSON import and export.
- Accessible non-map alternatives.
- Offline mapping feasibility.

### Phase 5 — Offline synchronization

- Progressive Web App.
- IndexedDB storage.
- Offline data collection.
- Persistent synchronization queue.
- Idempotent API operations.
- Incremental synchronization.
- Conflict resolution.
- Retry mechanisms.
- Data integrity validation.
- Offline security and storage limitations.

### Phase 6 — Inspections and incident reporting

- Field inspections.
- Infrastructure condition assessments.
- Breakdown reporting.
- Incident categorization.
- Incident status tracking.
- Appropriate supporting evidence.

### Phase 7 — Maintenance management

- Work orders.
- Maintenance assignment.
- Repair tracking.
- Maintenance history.
- Operational accountability.

### Phase 8 — Institutional dashboards

- Infrastructure functionality indicators.
- Incident reporting.
- Maintenance performance.
- Geographic summaries.
- Institutional reporting.
- CSV and GeoJSON exports.

### Phase 9 — Interoperability

- Versioned REST APIs.
- OpenAPI documentation.
- Water Point Data Exchange compatibility assessment.
- External integration adapters.
- Open data publication controls.
- Data portability.
- Institutional identity federation assessment.

### Phase 10 — Security and DPG readiness

- Threat modelling.
- Privacy impact assessment requirements.
- Kenya Data Protection Act alignment assessment.
- Accessibility assessment.
- Dependency security.
- Container security.
- Backup and recovery.
- DPG Standard compliance assessment.
- Evidence register.
- Production readiness review.

### Phase 11 — Pilot and institutional co-design

- Pilot deployment architecture.
- Institutional onboarding.
- Field validation.
- User training.
- Stakeholder engagement framework.
- Monitoring and evaluation.
- Partner concept note.
- Funding strategy.
- Sustainability and ownership model.

Actual institutional engagements require human participation and approval. Do not fabricate interviews, partnerships, field findings or endorsements.


Development setup supports direct Django startup from backend using python-decouple.

Local development commands are available through make help.

Managers can now administer existing accounts locally. Institutional policy review remains open.

Session testing now covers the development proxy in CI.

Phase 2 includes local operator-assisted recovery and private account activity. Institutional policy validation remains open.

Phase 3 online register implemented with a bilingual field interface. Phase 4 will build mapping on the same scoped PostGIS records.

Phase 4 spatial register implemented. Administrative boundary management, GeoJSON exchange and measured offline tile feasibility remain open.

Phase 4 boundary exchange and synthetic tile estimates implemented. Phase 5 starts with the application shell. Offline map packs require field validation and permission from the data provider.

Phase 5 now has a static offline shell and transactional replay for asset writes. Next add protected draft storage and queue recovery.

Phase 5 supports offline capture of new assets in a prepared field session. The incremental pull API and status conflict review are implemented. Reviewed uploads now retry transient failures. Draft validation and rechecks are implemented. Draft limits and review privacy safeguards are implemented. Phase 6 begins with field inspections. Browser feed integration and pilot retention decisions remain open.

Phase 6 supports online inspections and condition history. Next add breakdown reporting and incident categories. Confirm condition definitions and field roles with operators before pilot use.

Phase 6 now includes categorized breakdown reports. Next add incident status tracking and review evidence requirements.

Phase 6 now tracks incident progress and resolutions. Review evidence types, privacy and retention next.

Phase 6 supports structured observations and internal reference codes. Media retention and permissions remain open for institutional review. Phase 7 begins with work orders.

Phase 7 supports standalone and incident-linked work orders. Next add maintenance assignment, then repair tracking.

Phase 6 and 7 activities are reachable from the register. Work orders link back to their source reports. Maintenance assignment remains next.
