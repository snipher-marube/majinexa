<p align="center">
  <a href="https://majinexa.readthedocs.io/en/latest/"><img src="docs/assets/majinexa.svg" width="84" height="84" alt="MajiNexa water drop"></a>
</p>

<h1 align="center">MajiNexa</h1>

<p align="center">A bilingual water infrastructure register for field teams and maintenance managers.</p>

<p align="center">
  <a href="https://majinexa.readthedocs.io/en/latest/"><img src="https://readthedocs.org/projects/majinexa/badge/?version=latest" alt="Read the Docs build"></a>
  <a href="https://github.com/snipher-marube/majinexa/actions/workflows/check.yml"><img src="https://github.com/snipher-marube/majinexa/actions/workflows/check.yml/badge.svg?branch=main" alt="Main branch checks"></a>
</p>

<p align="center">
  <a href="https://majinexa.readthedocs.io/en/latest/"><strong>Read the handbook</strong></a> ·
  <a href="docs/guide/first-session.md">First session</a> ·
  <a href="docs/guide/kiswahili.md">Kiswahili</a> ·
  <a href="docs/interoperability/first-request.md">API quickstart</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

MajiNexa connects a water point on a map to the people responsible for its maintenance. Register a borehole, record an inspection, report a leak and follow a work order through completion. Teams record service restoration separately so a closed order cannot silently change the reported water supply.

**Development preview · Phase 10.** Use synthetic data. [Production readiness](docs/deployment/production.md), [privacy review](docs/security/data-protection.md) and [deployment-scale recovery validation](docs/deployment/backup-recovery.md) remain open.

Download the first public prerelease [v0.1.0-alpha.1](https://github.com/snipher-marube/majinexa/releases/tag/v0.1.0-alpha.1). For newer development builds, download the checksummed **alpha-preview** bundle from a successful [Foundation run](https://github.com/snipher-marube/majinexa/actions/workflows/check.yml). See [preview verification and release drafts](docs/deployment/production.md#prepare-an-alpha-preview).

[![Desktop water asset register with synthetic service records](docs/guide/images/register-desktop.png)](docs/guide/field-guide.md)

[Keyboard navigation](docs/development/accessibility.md#linked-breakdowns-and-work-orders) · [Phone view](docs/guide/images/register-mobile.png) · [Area comparison](docs/guide/images/area-comparison.png) · [Sample files](docs/guide/examples.md)

## Start here

| Your goal | First step | Check the result |
| --- | --- | --- |
| Run a new instance | [Install and configure](docs/development/setup.md#first-run) | [Provision the first manager](docs/development/setup.md#first-manager) |
| Try a field visit | [Training borehole](docs/guide/first-session.md) | [Status meanings](docs/guide/glossary.md) |
| Manage a water team | [Roles and permissions](docs/guide/roles.md) | [Reports and downloads](docs/guide/reports.md) |
| Build an integration | [First API request](docs/interoperability/first-request.md) | [API compatibility](docs/interoperability/api-policy.md) and [WPdx](docs/interoperability/wpdx.md) |
| Review digital public good readiness | [DPG Standard assessment](docs/dpg/compliance-matrix.md) | [Outstanding actions](docs/dpg/readiness.md) |
| Assess a pilot | [Proposed exercise](docs/institutional-co-design/pilot-strategy.md) | [Evidence and gaps](docs/dpg/evidence-register.md) |

## Start locally

For a new checkout, follow [prerequisites and first run](docs/development/setup.md#first-run) to create the root `.env` and install locked dependencies. On a configured checkout run

```sh
make dev
```

Open [the app](http://127.0.0.1:5173) and check [database readiness](http://127.0.0.1:5173/api/v1/ready/). A fresh database has no default login or assets. Follow [first manager provisioning](docs/development/setup.md#first-manager) once for a new organization. Existing users should sign in with their issued accounts.

| Command from the repository root | Purpose |
| --- | --- |
| `make setup` | Install Python and frontend dependencies from lockfiles |
| `make dev` | Start the database, apply migrations and run both servers |
| `make backend` / `make frontend` | Start Django and Vite in separate terminals |
| `make pwa` | Preview the production web client on port 4178 with Django running |
| `make login-limit-check` | [Test the shared login limit](docs/deployment/production.md#shared-login-limit) with Nginx and OpenSSL |
| `make deploy-check` | Check [injected production settings](docs/deployment/production.md) without starting services |
| `make release-image-check` | [Scan the selected database image](docs/security/dependencies.md#repeat-the-checks) and block release on high or critical findings |
| `make alpine-recovery-check` | Build, restore and scan the [isolated Alpine candidate](docs/security/dependencies.md#alpine-evaluation) |
| `make db` / `make stop-db` | Start or stop PostGIS while keeping the data volume |
| `make docs` | Browse the handbook on [port 8001](http://127.0.0.1:8001) |
| `make recovery-check` | [Rehearse synthetic database backup, upgrade and rollback](docs/deployment/backup-recovery.md) |
| `make docs-check` | Build the handbook and verify links, images and logo consistency |

## Try one complete workflow

See the [register previews](docs/guide/field-guide.md#find-an-activity). Choose **Breakdowns** under **Water assets**. In an empty register, add the first asset. Report a breakdown, choose **Plan work for this report**, create a work order and follow the report number back to the incident. Choose **View linked work orders** to [check the repair and assignment](docs/guide/field-guide.md#check-linked-work). The [walkthrough](docs/guide/field-guide.md) includes sample values, map filters, evidence and status changes.

**Offline scope** — Managers can prepare a tab online and save encrypted registrations or [multi-asset inspection rounds](docs/guide/field-guide.md#prepare-an-inspection-round) during a connection loss. Review and send them online from the same browser and organization. You can [send selected drafts together](docs/guide/field-guide.md#send-selected-drafts). Use the [upload dashboard](docs/guide/field-guide.md#check-draft-uploads) to find drafts needing attention. After stopping an upload, check the register and retry from the same draft. Use **Record type** to [save a breakdown offline](docs/guide/field-guide.md#save-a-breakdown-offline). Reading history, updating incidents and managing work orders require connectivity. [Read the device precautions](docs/guide/field-guide.md#collect-new-assets-offline) before disconnecting.

## Explore the API

Read the [published API reference](https://majinexa.readthedocs.io/en/latest/interoperability/api/) without an account. For interactive access, start the app, sign in and expand **API documentation** below **Members**. Open [Swagger UI](http://127.0.0.1:5173/api/docs/), [ReDoc](http://127.0.0.1:5173/api/redoc/) or [OpenAPI YAML](http://127.0.0.1:5173/api/schema/) on the default local server. Swagger actions use your current permissions and can change stored records.

## Find a specific task

| Task | Where to start |
| --- | --- |
| Check the register and map | [Service status](docs/guide/field-guide.md#check-service-status) or [Compare areas](docs/guide/field-guide.md#compare-areas) |
| Follow a breakdown or repair | [Incident reports](docs/guide/field-guide.md#review-incident-reports) or [Maintenance](docs/guide/field-guide.md#review-maintenance-performance) |
| Print activity for a date range | [Institutional report](docs/guide/field-guide.md#generate-an-institutional-report) |
| Download matching points as a manager | [Export assets](docs/guide/field-guide.md#export-assets) |
| Transfer organization records | [Private ZIP](docs/guide/field-guide.md#transfer-organization-records) |
| Review or withdraw a summary | [Open data controls](docs/interoperability/api-policy.md#open-data-publication-controls) |
| Assess institutional sign-in | [Identity federation decision](docs/interoperability/identity.md) |
| Prepare a Kenyan privacy review | [Data flows and DPIA screening](docs/security/data-protection.md) |
| Review database upgrades | [Image findings and migration precautions](docs/security/dependencies.md) |
| Navigate by keyboard | [Accessibility checks](docs/development/accessibility.md) |

## Publish the handbook
Run `make docs` for a live preview and `make docs-check` before submitting changes. The [published handbook](https://majinexa.readthedocs.io/en/latest/) includes a searchable [task directory](docs/guide/tasks.md). Pull requests get a separate Read the Docs preview.

The repository includes a [Read the Docs configuration](.readthedocs.yaml) and a separate [documentation dependency list](requirements-docs.txt). Follow the [publishing guide](docs/deployment/read-the-docs.md) for first import, automatic rebuilds and troubleshooting.

## Work on the project

| Directory | Responsibility |
| --- | --- |
| [backend/accounts](backend/accounts/) | Local sessions, organization membership, geography and operator commands |
| [backend/registry](backend/registry/) | Assets, boundaries, reports, orders and write receipts |
| [frontend/src](frontend/src/) | React register, maps, bilingual forms and encrypted drafts |
| [frontend/e2e](frontend/e2e/) and [frontend/pwa](frontend/pwa/) | Chromium workflow and offline checks |
| [docs](docs/) | User guides, architecture, operations and institutional proposals |

Read the [architecture](docs/architecture/overview.md), [testing guide](docs/development/testing.md) and [contribution process](CONTRIBUTING.md). For a failed login or an empty list see [troubleshooting](docs/development/troubleshooting.md). Report sensitive issues through the [security process](SECURITY.md).

[Project status](PROJECT_STATUS.md) · [Backlog](TASKS.md) · [Changes](CHANGELOG.md) · [Governance](GOVERNANCE.md) · [Apache 2.0 licence](LICENSE)
