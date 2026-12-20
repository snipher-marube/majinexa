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
