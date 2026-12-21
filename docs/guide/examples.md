# Practice files

These examples contain synthetic records. Use an isolated development organization. Select a filename to open it or save it locally using your browser.

| File | Exercise | Expected result |
| --- | --- | --- |
| [Boundary GeoJSON](../examples/sample-boundary.geojson) | [Import a boundary](field-guide.md#administrative-boundaries) as a manager | The feature has code `TEST-01`. Compare the downloaded geometry with the original |
| [Point CSV](../examples/assets.csv) and [point GeoJSON](../examples/assets.geojson) | Compare the identifier and coordinates of `TEST-1` | Longitude 36, latitude 0. Both describe the same asset |
| [Institutional report PDF](../examples/institutional-report.pdf) | Locate the period and coverage | Compare the dated totals with the [report definitions](reports.md) |
| [WPdx field crosswalk](../examples/wpdx-crosswalk.csv) | Review required evidence | Mark every field that needs a visit rather than an asset record |
| [WPdx visit CSV](../examples/wpdx-synthetic.csv) | Follow `DEMO-17` across two dates | Water was observed in March and absent in April. Keep both observations |

Only the boundary file belongs in the boundary importer. The point files illustrate exports. The visit files support a [local adapter rehearsal](../interoperability/wpdx.md#local-adapter). No partner submission is configured.

## Screen references

[Desktop register](images/register-desktop.png) · [Phone register](images/register-mobile.png) · [Area comparison](images/area-comparison.png)

Use the [first session](first-session.md) to create your own training record. The codes in different exercises are independent.
