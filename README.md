# MajiNexa
Provisional offline-first water infrastructure project originating in Kenya. See [setup](docs/development/setup.md), [status](PROJECT_STATUS.md) and [roadmap](ROADMAP.md).

## Run locally

From the repository root, follow [first-time setup](docs/development/setup.md) for prerequisites and local secrets. After setup, run both applications with

```sh
make dev
```

Open [MajiNexa](http://127.0.0.1:5173). Press Ctrl+C to stop the applications. PostGIS stays available until you run `make stop-db`.

| Command | Purpose |
| --- | --- |
| `make setup` | Install locked Python and frontend dependencies |
| `make backend` | Start PostGIS, apply pending migrations and serve Django on port 8000 |
| `make frontend` | Start Vite on port 5173 with API proxying |
| `make db` | Start the database alone |
| `make help` | List commands |

Use separate terminals for the individual app commands. Check [API readiness](http://127.0.0.1:8000/api/v1/ready/) or see [troubleshooting](docs/development/troubleshooting.md). For sign-in, follow [first manager setup](docs/development/setup.md#first-manager).

Development only. See [testing](docs/development/testing.md) and [Apache 2.0 licence](LICENSE).

## Try the field register

Sign in as a manager, choose an organization and select **Register asset**. Enter a unique code, classification, institutional owner and operator, reported condition and decimal coordinates. Open a row to review its history or change its status. Viewers can inspect assets and history. Changes require a connection. Use synthetic records in development.

### Find assets by location

Select **Show map** to see markers for the current register page. Pan or zoom, then choose **Search this area** to search all assets in the active organization within that window. Select a marker to open its record. Use **Clear area** to remove the filter. **Filter by coordinates** works without a map. The default view uses a geographic grid. See [map configuration](docs/development/setup.md#map-background) for optional background tiles.

### Administrative boundaries

In a development organization, open **Administrative boundaries** as a manager. Import the [synthetic GeoJSON example](docs/examples/sample-boundary.geojson) once. Select **TEST-01** to filter the list, then **Show map** to inspect the outline. **Download GeoJSON** exports the selected boundary. **All areas** clears the selection. The example rectangle has no official standing.

## Preview the offline shell

Run `make setup`, then `make backend`. In another terminal run `make pwa` and open http://127.0.0.1:4178. Wait for the service worker to activate before testing offline reload. Use the browser install action where supported. The normal Vite development server does not install a worker.

The shell and language preference are available offline. The register requires a live session. A disconnection can discard unsaved input. Reconnect and check recent changes before submitting again. Always sign out while online before handing over a shared device.

### Collect new assets offline

1. While online, sign in as a manager, select your organization and choose **Field mode**.
2. Keep that tab open when leaving coverage. Enter a new asset and select **Save on device**. Wait for the confirmation before entering another.
3. Select **Finish collection**. Reconnect and sign in with the same account and organization.
4. Select **Review drafts** and **Send to register** for each verified record. Temporary failures trigger up to two retries. If sending still fails, review access and connectivity and retry from that same draft.

Field mode allows up to 100 pending drafts per account and organization in this browser. Send reviewed drafts to make room. If the browser runs out of space, keep the unsaved form open, free space without clearing site data and retry. Switching tabs closes draft review. Reopen it online to continue.

If the queue reports unverified drafts, stay on the same browser profile and origin. Select **Recheck drafts** online after access or the original key has been restored. If the warning persists, contact your operator before re-entering records. Keep site data intact to avoid losing unsent work.

A saved draft survives a reload on the same browser profile and origin. Starting another field session or opening saved data requires a connection. Clearing site data can destroy pending drafts. Use synthetic records until institutional device policies have been approved.

## Field inspections

Run `make backend` to apply the inspection migration and `make frontend` in another terminal. While online, open a water asset and expand **Field inspections**. Managers enter the local observation time, select a physical condition and describe the findings. Keep personal details out of the notes. Select **Record inspection**. Members can read the history in observation order, newest first.

Inspection entries are append-only. An assessment leaves the operating status unchanged. After an interrupted submission, retry the unchanged form in the same panel. If you closed it, check the history before submitting again.

## Report a breakdown

Run `make backend` to apply migrations. While online, open an asset and expand **Breakdown reports**. Managers can enter the local observation time, select a category and describe the failure and service impact. Leave out personal details. Select **Report breakdown**. Members can review the history, newest observation first.

Reporting leaves the operational status unchanged. Update it separately when appropriate. After a connection failure, retry the unchanged form in the same panel. If you closed the asset, check the history before submitting again.

## Track a breakdown

Run `make backend` to apply registry migration 0006. Open **Breakdown reports** on an asset and expand **Status updates** under a report. Members can read the timeline. Managers can select **In progress** or **Resolved**, explain the change without personal details and select **Update incident**. To reopen a resolved report, choose **In progress** and explain why.

If another manager has updated the incident, review the refreshed history and choose the next status again. The asset’s operating status is managed separately.

## Add supporting evidence

Run `make backend` to apply registry migration 0007. As a manager, expand **Supporting evidence (optional)** when recording an inspection or breakdown. Enter measured flow in litres per minute and pressure in kilopascals. Leave unmeasured values blank. Zero records a measured zero.

You can also enter an internal record code such as `LOG-42`. Keep the original record with the operator. Avoid personal identifiers and links. Members of the organization can read these entries in report history. The forms accept evidence at creation only and do not upload files.

## Create a work order

Run `make backend` to apply registry migration 0008. While online, open an asset and expand **Work orders**. Managers can select **Routine** or **Urgent**, describe the work without personal details, and choose **Create work order**. Members can review the list, newest first.

To link a specific breakdown, open **Breakdown reports** and select **Plan work for this report**. Confirm the report number above the form. **Remove link** keeps the request standalone. Creating an order leaves both the incident and asset status unchanged. Priority does not send an alert or assign a worker.

After a connection failure, retry the unchanged form in the same panel. If you left the asset, check its order list before submitting again.

## Manager navigation

Under **Water assets**, choose an asset on the current register page. A single asset is selected automatically. In an empty organization, a manager can choose a shortcut first. Complete **Register asset** to continue directly to the chosen activity. Clear area filters if they hide existing assets.

| Shortcut | Available actions |
| --- | --- |
| Inspections | Record or review field inspections and supporting evidence |
| Breakdowns | Report a failure, add evidence, expand Status updates or choose Plan work for this report |
| Work orders | Create or review orders. Select Breakdown report # on a linked order to open its source. Choose Show all breakdowns to return to the full list. |

Viewers can navigate existing records and history. Only managers see creation and update controls.
