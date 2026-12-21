# MajiNexa

MajiNexa helps water teams register infrastructure, record inspections, follow breakdowns and request maintenance. It combines an English and Kiswahili web client with a Django API and a spatial PostgreSQL database.

**Development preview · Phase 10** — Read the [API compatibility and publication policy](docs/interoperability/api-policy.md) and [WPdx compatibility assessment](docs/interoperability/wpdx.md) before planning an integration. Use synthetic data while institutional access, retention and recovery procedures are under review.

Under **Water assets**, choose a task.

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

[Handbook](docs/index.md) · [Field guide](docs/guide/field-guide.md) · [Kiswahili](docs/guide/kiswahili.md) · [API](docs/interoperability/api.md) · [Roadmap](ROADMAP.md)

## Explore the API

Read the [published API reference](https://majinexa.readthedocs.io/en/latest/interoperability/api/) without an account. For interactive access, start the app, sign in and expand **API documentation** below **Members**. Open [Swagger UI](http://127.0.0.1:5173/api/docs/), [ReDoc](http://127.0.0.1:5173/api/redoc/) or [OpenAPI YAML](http://127.0.0.1:5173/api/schema/) on the default local server. Swagger actions use your current permissions and can change stored records.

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
| `make db` / `make stop-db` | Start or stop PostGIS while keeping the data volume |
| `make docs` | Browse the handbook on [port 8001](http://127.0.0.1:8001) |

## Try one complete workflow

See the [register previews](docs/guide/field-guide.md#find-an-activity). Choose **Breakdowns** under **Water assets**. In an empty register, add the first asset. Report a breakdown, choose **Plan work for this report**, create a work order and follow the report number back to the incident. Choose **View linked work orders** to [check the repair and assignment](docs/guide/field-guide.md#check-linked-work). The [walkthrough](docs/guide/field-guide.md) includes sample values, map filters, evidence and status changes.

**Offline scope** — Managers can prepare a tab online and save encrypted new asset drafts during a connection loss. Review and send them online from the same browser and organization. Inspections, incidents and work orders require connectivity. [Read the device precautions](docs/guide/field-guide.md#collect-new-assets-offline) before disconnecting.

## Publish the handbook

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
