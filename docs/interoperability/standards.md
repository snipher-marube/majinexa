# Exchange conventions

| Value | MajiNexa convention | Check before mapping |
| --- | --- | --- |
| Asset identifier | UUID plus a code unique within one organization | Keep the organization with each local code |
| Geometry | WGS84 coordinates, GeoJSON longitude then latitude | Check axis order and precision against a known point |
| Status | Working, limited, down or unknown | Preserve unknown when a partner category has no equivalent |
| Condition | Good, fair, poor or critical | Keep physical condition separate from operational status |
| Observation time | Client observation and server recording time | Preserve the timezone offset and distinguish late entry |
| Readings | Flow in L/min and pressure in kPa | Record conversion rules and keep missing values distinct from zero |

## Boundary round trip

Use the [synthetic GeoJSON file](../examples/sample-boundary.geojson) in a development organization. Verify its code, name, level and source after import. Download the result and compare spatial coverage. A polygon may return as a multipolygon. Equivalent geometry need not have identical JSON bytes.

The administrative exchange profile excludes asset records. The [WPdx crosswalk and synthetic checks](wpdx.md) document the limits of using asset records for visit-based exchange.

## Portable register version 1

Use the [manager download](../guide/field-guide.md#transfer-organization-records) for a private handover. The ZIP contains one consistent snapshot. Check `manifest.json` for `version`, `organization_id`, `organization_name`, `created_at` and a `counts` map keyed by filename. Each UTF-8 JSON Lines file has one object per line, ordered by primary key. Empty files have zero rows.

| File | Join and interpretation |
| --- | --- |
| assets.jsonl | UUID `id`, local code, name, kind, owner, operator, current status, GeoJSON location and update time |
| status_events.jsonl | Join `asset_id` to assets. Preserve status and creation time |
| inspections.jsonl | Join `asset_id` to assets. Keep condition separate from service status |
| incidents.jsonl | Join `asset_id` to assets. Preserve category, status and revision |
| incident_updates.jsonl | Join `incident_id` to incidents. Order by revision |
| work_orders.jsonl | Join `asset_id` to assets and optional `incident_id` to incidents |
| assignments.jsonl | Join `order_id` to work orders. Only event ID, order ID, revision and time are included |
| repair_updates.jsonl | Join `order_id` to work orders. Preserve repair revision and assignment revision |
| units.jsonl | UUID `id` and optional `parent_id` within this file |
| boundaries.jsonl | Join `unit_id` to units. Geometry is a WGS84 GeoJSON MultiPolygon |

Validate ZIP integrity, compare line totals to the manifest and verify every populated foreign key before accepting a transfer. Scope local integer IDs by source organization and table. Use ISO 8601 timestamps and preserve decimal strings for flow and pressure. A null reading is missing. Evidence references are text only.

The ZIP contains sensitive free text and precise points. It excludes accounts, staff identity fields, assignment reasons, audit and publication records, write receipts and unsent drafts. It supports migration into a separately mapped system. Restoring a deployment still requires a database backup. There is no automatic ZIP import.
