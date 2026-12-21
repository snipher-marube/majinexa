# API reference

[First request](first-request.md) · [Response codes](#response-codes) · [Asset endpoints](#water-asset-registry) · [Downloads](#asset-exports)

Application endpoints use the /api/v1/ prefix. Documentation pages use /api/ directly. Preserve trailing slashes. The browser uses Django sessions and CSRF tokens. API clients should use the authenticated organization list to select a scope before constructing asset URLs.

See [API compatibility and publication](api-policy.md) for version selection, change review and migration guidance.

## Interactive documentation

For a configured checkout, run `uv sync --locked`, restart with `make dev` and [sign in](../development/setup.md) at [the local app](http://127.0.0.1:5173/). Expand **API documentation** below **Members**. The following links point to your own development server. This handbook does not host a live API.

| Task | Local URL |
| --- | --- |
| Search endpoints and send a request | [Swagger UI](http://127.0.0.1:5173/api/docs/) |
| Read operation and payload definitions | [ReDoc](http://127.0.0.1:5173/api/redoc/) |
| Download the contract for an API client | [YAML](http://127.0.0.1:5173/api/schema/) or [JSON](http://127.0.0.1:5173/api/schema/?format=json) |

Try **GET /api/v1/organizations/** in Swagger UI. Choose **Try it out**, then **Execute**. Use a returned organization ID to explore the register. Swagger sends real requests with the current session. Use synthetic records when testing changes. Viewing an operation grants no additional access.

All three routes require an active session. Open Swagger or ReDoc through the frontend on port 5173. When signed out, you will return to the viewer after signing in. Django alone on port 8000 does not serve the sign-in screen. A direct schema download still returns 403 without a session. Sign in on the same hostname and retry. Cookies for localhost and 127.0.0.1 are separate.

The application links download both file formats. Importing the contract into another tool does not transfer the browser session. Follow [session setup](#institutional-sessions) for authenticated calls. Close documentation tabs after use, especially on shared devices.

## Generate the contract

From a configured development checkout, generate the OpenAPI schema with

```sh
uv run backend/manage.py spectacular --validate --fail-on-warn --file /tmp/majinexa-schema.yml
```

This command generates the contract without starting the browser application. Keep generated files outside version control unless reviewed for distribution.

## Response codes

| Response | Typical meaning | Client action |
| --- | --- | --- |
| 200, 201, 204 | Read or update, creation, or success without a body | Avoid parsing a body for 204 |
| 400 | Invalid field, time, geometry or transition | Correct the input before retrying |
| 403 | Session, permission or CSRF failure | Check sign-in, role and token |
| 404 | Unknown or inaccessible resource | Refresh scope and parent identifiers |
| 409 | Stale revision or conflicting operation key | Review the latest record and the original request |
| 429 | Rate limit reached | Stop repeated attempts and respect the server delay |
| 503 | Dependency unavailable | Check readiness and preserve unsent work |

## Health probes

Public GET /api/v1/health/ checks process availability. GET /api/v1/ready/ checks PostGIS and returns 503 on database failure. Probes must omit exception details.

## Institutional sessions

Authenticated GET /api/v1/organizations/ returns the caller's memberships as organization IDs and names. GET /api/v1/organizations/{organization_id}/units/ lists accessible units. Both use page numbers with 50 results per page. Foreign or revoked organization reads return 404. Anonymous requests return 403.

Managers can POST JSON to the units URL. Send the csrftoken cookie value from the organization list request as X-CSRFToken. A successful creation returns 201. Duplicate codes and invalid parents return 400. Viewer writes return 403.

```json
{"name":"North","code":"N01","level":"District","parent_id":null}
```

Keep institutional responses out of offline caches.

### Sign-in sequence

GET /api/v1/session/csrf/ sets the CSRF cookie. Send username and password to POST /api/v1/session/login/ with X-CSRFToken. Re-read the cookie after sign-in as Django rotates it. GET /api/v1/session/ returns user_id or 403. DELETE /api/v1/session/ requires the current token and invalidates the session, returning 204. Sessions expire after eight hours or browser close under the configured policy.

GET /api/v1/organizations/{organization_id}/membership-events/ returns paginated newest-first membership history to active managers. Viewers and outsiders receive 404. A null actor_id on provision denotes an operator command. The host login stays out of the response.

## Membership administration

Organization list entries now include the caller's role. Only active managers may access /api/v1/organizations/{organization_id}/memberships/. All writes require session CSRF protection. Responses prohibit caching.

| Method | Path relative to memberships/ | Request and result |
| --- | --- | --- |
| GET | collection | Page of up to 50 grants with id, user_id and role |
| POST | collection | Supply an existing active user_id UUID and role (viewer or manager). Returns 201. |
| PATCH | {id}/ | Supply role. Returns the current grant. Use the returned ID for future writes. |
| DELETE | {id}/ | Revoke this grant only. Returns 204. |

Invalid roles, duplicate grants and unavailable accounts return 400. Managers cannot edit or remove themselves (403). Foreign organizations, nonmanager access and stale grant IDs return 404. Refetch after a change or uncertain network outcome.

GET /api/v1/session/activity/ requires an authenticated session. It returns up to 50 events per page, newest first, scoped to the caller even for managers. Each item contains action (sign_in, sign_out or recovery) and created_at. Operator names and other users are excluded. Responses prohibit caching.

## Water asset registry

The base path is /api/v1/organizations/{organization_id}/assets/. All endpoints require an active institutional session. Writes require the CSRF header and manager access. Lists use 50 records per page. Responses prohibit browser caching.

| Method | Relative path | Result |
| --- | --- | --- |
| GET | collection | Most recently updated assets first |
| POST | collection | Create an asset and initial event, returning 201 |
| PATCH | {asset_id}/status/ | Set status with expected_updated_at, returning the updated asset |
| GET | draft-key/ | Manager-only key for device drafts |
| GET | boundaries/ | Administrative boundary metadata and service counts |
| POST | boundaries/ | Import a GeoJSON collection |
| GET | boundaries/{unit_id}/ | Retrieve one boundary collection |
| GET | export/csv/ | Manager download of [asset rows](#asset-exports) |
| GET | export/geojson/ | Manager download of [asset points](#asset-exports) |
| GET | portable/ | Manager-only [versioned ZIP](standards.md#portable-register-version-1) for the whole organization |
| GET | publications/{snapshot_id}/ | Manager download of an approved organization summary |
| GET | report/?start=2026-01-01&end=2026-01-31 | [Institutional report](#institutional-report) for members |
| GET | changes/?after=0 | Current asset snapshots since a cursor |
| GET | {asset_id}/history/ | Status and recorded time, newest first |
| GET | {asset_id}/work-orders/ | Paginated work orders, newest first |
| POST | {asset_id}/work-orders/ | Create an order, returning 201 |
| GET | {asset_id}/work-orders/{order_id}/repairs/ | Member access to paginated updates, newest revision first |
| POST | {asset_id}/work-orders/{order_id}/repairs/ | Manager records a repair update |
| GET | {asset_id}/work-orders/{order_id}/assignments/ | Manager-only assignment history, newest first |
| POST | {asset_id}/work-orders/{order_id}/assignments/ | Assign, reassign or clear with a reason |
| GET | {asset_id}/inspections/ | Paginated observations, newest observation first |
| POST | {asset_id}/inspections/ | Record a condition assessment, returning 201 |
| GET | {asset_id}/incidents/ | Paginated breakdown history, newest observation first |
| POST | {asset_id}/incidents/ | Record a categorized breakdown, returning 201 |
| GET | {asset_id}/incidents/{incident_id}/updates/ | Paginated changes in descending revision order |
| POST | {asset_id}/incidents/{incident_id}/updates/ | Record a status change and note, returning 201 |

Synthetic registration example

```json
{"name":"Example borehole","code":"BH-01","kind":"borehole","owner":"Example County","operator":"Example Group","latitude":-1.29,"longitude":36.81,"status":"unknown"}
```

Codes start with an ASCII letter or digit and may include periods, hyphens and underscores. Codes are uppercased and limited to 48 characters. Types are borehole, well, spring, tap, tank and other. Status accepts working, limited, down and unknown. Coordinates must be finite decimal degrees within latitude ±90 and longitude ±180. Reject invalid fields and duplicate codes with 400. Foreign reads return 404 and unauthorized writes return 403.

### Geographic search

GET the asset collection with an optional bbox query parameter in west,south,east,north order. For example, bbox=36.7,-1.4,36.9,-1.2 filters by decimal longitude and latitude. Edges count as matches. West greater than east crosses the antimeridian, e.g. bbox=170,-10,-170,10. Use -180 for a west edge on the date line and 180 for an east edge there. Invalid or zero-area windows return 400. Pagination and counts apply after filtering by membership and position.

### Administrative boundary exchange

Use /api/v1/organizations/{organization_id}/assets/boundaries/ with the authenticated session. GET returns paginated unit metadata. Each unit includes `status_counts` with working, limited, down and unknown counts for the entire polygon in the current organization. Empty areas return four zeros. Shared edge points and overlapping areas count in each matching unit. Use the unit_id with the asset register to [inspect the area](../guide/field-guide.md#compare-areas). GET {unit_id}/ returns one GeoJSON FeatureCollection with a MultiPolygon. Members including viewers can retrieve geometry for mapping. The download shortcut is shown only to managers. Receiving geometry implies the ability to save it.

Manager POST accepts application/geo+json or application/json with the CSRF header. Supply a FeatureCollection with 1–50 features, up to 1,000,000 bytes. Required properties are code, name, level and source. Use two-dimensional WGS84 longitude, latitude pairs with closed rings and valid Polygon or MultiPolygon topology. Split date-line crossings before upload. See the [example](../examples/sample-boundary.geojson).

A successful import returns 201. The server creates missing units or links matching codes when name and level agree. Existing parent links survive. New units have no parent. Conflicts and invalid features reject the entire batch with 400. The profile excludes custom properties and asset records. No geometry replacement is exposed.

On the assets collection, unit={unit_id} limits results to points intersecting that boundary, including its edges. A bbox further narrows the selection. Foreign unit IDs return 404.

## Retrying asset writes

For asset POST and status PATCH, send an Idempotency-Key header containing a UUID. Reuse the key only with the same validated input and target. The first success returns 201 or 200 respectively. A replay returns the original body and status with Idempotency-Replayed set to true. Invalid UUIDs return 400 and conflicting reuse returns 409. Current authorization is required even for replay. Omitting the header retains the original API behavior.

GET /api/v1/organizations/{organization_id}/assets/draft-key/ returns user_id and base64 key material only to active managers. Require HTTPS outside loopback. Never log, share or persist this response. Registration, inspection and incident POST requests accept the original user UUID in `X-Draft-Owner` alongside `Idempotency-Key`. For an inspection or incident retry use the original asset path, operation UUID and observation timestamp. An owner mismatch returns 403, including after a browser session changes account.

### Incremental asset reads and status writes

Start GET changes/ with after=0 per organization. The response contains results, cursor and has_more. Persist the returned cursor for the same organization and pass it as after on the next call. Drain pages while has_more is true. Apply results by asset ID even across repeated pages. Membership is checked on every request. This feed covers registration and status changes only.

Status PATCH requires status and expected_updated_at copied exactly from the asset updated_at string. Missing input returns 400. On 409 refresh the record and resolve any differences before submitting a new operation. Older clients must upgrade before editing status.

### Inspection example

Send the observation timestamp with a timezone offset. The browser converts local time to UTC. Future observations and blank findings are rejected. Findings allow up to 1,000 characters. Condition accepts good, fair, poor or critical.

```json
{"observed_at":"2026-01-20T09:30:00+03:00","condition":"poor","findings":"Crack along the pump apron."}
```

The response adds id and recorded_at. Current managers may send an Idempotency-Key UUID for replay. Reusing it for another asset or changed input returns 409. GET requires active organization membership. Edit and delete routes are unavailable.

### Breakdown report example

```json
{"observed_at":"2026-01-20T09:30:00+03:00","category":"leak","findings":"Split pipe at the outlet. Flow reduced."}
```

Category accepts mechanical, electrical, leak, blockage, structural or other. Supply a timestamp with a timezone offset and up to 1,000 characters of findings. Blank findings and future observations return 400. The response adds id and recorded_at. An optional Idempotency-Key UUID supports retries under current manager access. Changed input or a different operation under the same key returns 409. Reports are online only and separate from the asset changes feed.

### Incident updates

Incident listings now include read-only status and revision. A new report starts as reported at revision zero. GET updates lists subsequent changes. Use the original report recorded_at for the initial timeline entry.

```json
{"expected_revision":0,"status":"in_progress","note":"Isolated the leaking section."}
```

Managers may submit in_progress or resolved with a nonblank note of up to 1,000 characters. Unchanged or invalid targets return 400. A stale expected_revision returns 409. Refresh the report and review history before choosing again. Reusing the same Idempotency-Key UUID for an unchanged successful operation returns its original revision, status, note and recorded_at. Fetch the listing for current status.

### Optional evidence on inspections and incidents

Add any of these fields to the creation request. Omit unknown readings. Zero is meaningful. Both report histories include these fields. Existing reports have null readings and an empty reference code.

| Field | Input |
| --- | --- |
| flow_lpm | Litres per minute, 0 to 9999999.999, up to three decimal places |
| pressure_kpa | Kilopascals, same range and precision |
| evidence_ref | 1–48 ASCII letters, digits, underscores or hyphens, starting with a letter or digit |

The API returns readings as decimal strings. An unchanged retry with equivalent decimal precision replays the receipt. Changing evidence under the same operation key returns 409. Uploads are rejected. Codes are plain text and cannot contain URLs.

### Create a work order

```json
{"priority":"urgent","instructions":"Replace the outlet seal and check for leaks.","incident_id":42}
```

Specify routine or urgent and 1–1,000 nonblank characters of instructions. Omit incident_id or send null for standalone work. A supplied report must belong to the asset in the URL. Missing and unrelated reports return 404. Responses include the order id, priority, instructions, incident_id and created_at.

Send an Idempotency-Key UUID to retry the same input under current manager access. Changed input under a reused key returns 409. Members can read the order list. Creation does not change incident or asset status.

On GET {asset_id}/incidents/, the optional incident_id parameter selects one report for a work order link. It is a positive integer. The normal asset and organization checks still apply. A report belonging to another asset returns an empty page.

### Work order assignments

Read the order’s assignment_revision and assignment summary (unassigned, mine, assigned or inactive). Managers can request memberships/?active_only=true under the organization and use the returned grant ID. Submit to the order’s assignments/ collection with a new Idempotency-Key UUID.

```json
{"membership_id":7,"expected_revision":0,"reason":"Scheduled site visit"}
```

Send an explicit null membership_id to clear responsibility. Reasons require 1–500 characters. A successful response returns 201 and the event with revision, actor_id, recipient_id, membership_id, reason and created_at. Retry unchanged input with the original key. Refresh the order after replay.

An unchanged target returns 400. A missing, foreign or inactive grant returns 404. Stale revisions and conflicting receipt reuse return 409. Only managers may read this history. Other members see a relative summary on the order without assignment identities or notes.

### Repair updates

Read `repair_status`, `repair_revision` and `assignment_revision` from the order. Send a UUID in `Idempotency-Key` and copy both revisions into the request.

```json
{"status":"in_progress","note":"Removed the worn seal","expected_revision":0,"expected_assignment_revision":1}
```

Orders start at `requested`. Open orders accept `in_progress`, `blocked` and `completed`. Only `in_progress` reopens completed work. Retry an identical submission with the same key. On 409, refresh the order and history before submitting a revised update with a new key. Each history entry includes revision, status, note and recorded_at.

### Trace linked work

Use `GET work-orders/?incident_id=7` under the asset to list orders for breakdown 7. Pagination applies after filtering. An unmatched positive ID returns an empty page. Use the order’s `incident_id` with `GET incidents/?incident_id=7` to return to the report.

Repair history GET includes `actor_id` and `assignment_revision` only for managers of this organization. Match that revision to the same order’s assignments. See [how to interpret a revision](../guide/field-guide.md#check-linked-work).

## Service status counts

Use `GET /api/v1/organizations/{organization_id}/assets/?status=limited` as a current member. The optional status accepts `working`, `limited`, `down` or `unknown`. Invalid values return 400.

The paginated response adds `status_counts`, for example `{"working":6,"limited":2,"down":1,"unknown":1}`. These counts include all pages after applying unit and bbox filters and before applying status. Here the limited share is 2 of 10 (20%) and the filtered count is 2. Empty areas return four zeros. [Follow the dashboard walkthrough](../guide/field-guide.md#check-service-status).

## Incident counts

Use `GET /api/v1/organizations/{organization_id}/assets/?incident_status=reported`. The register returns distinct assets with matching reports. Its `incident_counts` object counts all reports by current state after organization, unit, bbox and service status filters and before the incident filter. For example, `{"reported":2,"in_progress":0,"resolved":1}` can describe three reports on one asset. The service distribution in `status_counts` stays independent of both status filters.

Use `GET assets/{asset_id}/incidents/?incident_status=reported` under the same organization to fetch matching reports. Both endpoints accept reported, in_progress and resolved. Invalid values return 400. Omit the parameter to remove this filter. [Field walkthrough](../guide/field-guide.md#review-incident-reports).

## Maintenance performance

Use `GET /api/v1/organizations/{organization_id}/assets/?repair_status=blocked`. The register returns distinct assets. Use `GET assets/{asset_id}/work-orders/?repair_status=blocked` under the organization to fetch orders. Both accept requested, in_progress, blocked and completed. Invalid values return 400. Pass the same optional incident_status to both endpoints to restrict orders to linked incidents in that state.

The register returns `repair_counts` across all pages after geography, service and incident filters, before repair filtering. Divide completed by the sum of the four counts for the completion share. Zero orders leaves this share undefined. `mean_completion_seconds` averages the elapsed seconds between order creation and the latest completion revision for currently completed orders with a matching update. It is null when no such updates exist. [Dashboard walkthrough](../guide/field-guide.md#review-maintenance-performance).

## Institutional report

Organization members can request `GET /api/v1/organizations/{organization_id}/assets/report/?start=2026-01-01&end=2026-01-31`. Supply an optional `unit` UUID for one administrative boundary, including edge points. Without it the report covers the entire organization. Only the dates and unit change report scope.

Both dates are required in YYYY-MM-DD format. The interval begins at midnight UTC and ends just before the following midnight or at generation time for today. Invalid, reversed or future dates return 400. Inaccessible organizations and foreign boundaries return 404.

The response includes organization, area, start, end, generated_at and the selected unit ID when supplied. Inspections and incidents use recorded_at. Orders use created_at. Resolved and completed count distinct incident and work order IDs with a matching update recorded during the period. No notes, coordinates or staff identifiers are included. [Print the report](../guide/field-guide.md#generate-an-institutional-report).

## Asset exports

When a release is active the register includes an optional `publication_id` for managers. Use it as `snapshot_id` in `GET /api/v1/organizations/{organization_id}/assets/publications/{snapshot_id}/`. The JSON attachment contains `id`, `captured_at`, `terms`, `attribution` and organization-wide `status_counts`. Filters do not change the snapshot. Anonymous requests return 403. An inaccessible, unapproved, expired or withdrawn version returns 404. See [publication controls](api-policy.md#open-data-publication-controls).

Managers can request `GET /api/v1/organizations/{organization_id}/assets/export/csv/?status=limited` or `GET /api/v1/organizations/{organization_id}/assets/export/geojson/?status=limited`. The path selects the file type. Use the same unit, bbox, status, incident_status and repair_status filters as the register. Pagination does not apply. Invalid filters return 400 and inaccessible organizations or boundaries return 404.

[CSV example](../examples/assets.csv) uses UTF-8 with a header for id, code, name, kind, status, updated_at, longitude and latitude. Import codes as text to preserve leading zeros. Formula-like names receive a leading apostrophe in CSV. [GeoJSON example](../examples/assets.geojson) uses a FeatureCollection with WGS84 Point coordinates in longitude, latitude order. The asset UUID is the feature ID. Properties retain the original name, code, kind, status and update timestamp.

Empty matches yield a header or an empty collection. Both formats omit owner, operator, account identifiers and notes. Review the [WPdx mapping gaps](wpdx.md) before reusing these asset snapshots for visit-based exchange. [Download from the register](../guide/field-guide.md#export-assets).

## Private transfer

Request `GET /api/v1/organizations/{organization_id}/assets/portable/` with an active manager session. The response is an `application/zip` attachment. Query parameters and inconsistent cross-scope links return 400. Anonymous requests return 403 and inaccessible organizations return 404. See the [file layout and verification steps](standards.md#portable-register-version-1).
