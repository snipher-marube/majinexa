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
