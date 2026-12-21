# Water Point Data Exchange compatibility

**The fields map only partially.** Keep MajiNexa v1 register downloads out of automatic WPdx submission. Both exports describe assets. A WPdx observation needs evidence from a particular visit. The register does not capture an explicit answer about water presence at that visit.

This review uses the [January 2021 Water Point Data Standard, pages 1–3](https://www.waterpointdata.org/wp-content/uploads/2021/04/WPDx_Data_Standard.pdf) linked from the [WPdx sharing page](https://www.waterpointdata.org/share-data/). The [field crosswalk](../examples/wpdx-crosswalk.csv) covers the required, alternative and optional fields in that edition. The mapping decisions below are MajiNexa proposals. No records were submitted or certified.

## Required evidence

The [standard, page 1](https://www.waterpointdata.org/wp-content/uploads/2021/04/WPDx_Data_Standard.pdf#page=1) specifies five required fields and a choice of at least one source or technology field.

| WPdx field | Candidate in MajiNexa | Decision for an adapter |
| --- | --- | --- |
| `#lat_deg`, `#lon_deg` | CSV latitude and longitude or GeoJSON point | Read GeoJSON as longitude first. Verify WGS84, bounds and source precision of at least four decimal places. Extra trailing zeros cannot establish measured precision. |
| `#status_id` | No direct field | Require evidence of water presence at the visit. Limited flow can mean yes. Never infer no from an unknown state, a missing reading or an open incident. |
| `#report_date` | Inspection observation time | Confirm this is the same visit and recover the collection date in the verified field timezone. Exclude edit, synchronization and server recording times. |
| `#source` | Organization name | Confirm the collector. The account host, operator and owner can be different organizations. |
| `#water_source` or `#water_tech` | Asset kind plus survey evidence | Confirm a source such as a borehole. A tank alone identifies neither its source nor its delivery technology. Hold records lacking both. |

For optional fields, keep physical condition (`#status`) separate from water presence (`#status_id`). Only use an inspection from the same visit. Confirm the provider's point identifier before sharing it. Preserve organization scope internally because asset codes can repeat across organizations. Keep notes, staff references and private URLs out of the default mapping. See [exchange conventions](standards.md).

## Synthetic checks

| Input | Expected result |
| --- | --- |
| [Register CSV](../examples/assets.csv) and [GeoJSON](../examples/assets.geojson) | Both describe TEST-1 at longitude 36 and latitude 0. Zero is a valid latitude. Hold for precision evidence, visit date, collector and water presence. The borehole classification needs confirmation. |
| [Two synthetic visits](../examples/wpdx-synthetic.csv) | DEMO-17 has explicitly observed limited flow in March and no water in April. Keep two observations for one point. The example illustrates the minimum fields with a source and no technology. |
| Visit at 00:15 on 1 March with offset +03:00 | Preserve 1 March when the collection timezone is confirmed, even though UTC falls on 28 February. |
| Same source record delivered twice | Use the provider's stable observation key to detect replay. Flag conflicting revisions for review. Neither matching coordinates nor a shared point ID alone prove duplication. |
| Imported water presence of yes with no service detail | Preserve the original observation. A yes cannot distinguish limited from full service. Avoid overwriting the asset's current status. |

## Before connecting a partner

1. Recheck the target standard and [WPdx submission guidance](https://www.waterpointdata.org/share-data/). Confirm eligible infrastructure, the observation key, field timezone, coordinate precision and vocabulary with the collector.
2. Rehearse the synthetic cases locally. Keep a reason for each held record, compare input and output counts and verify that retries preserve visit history. A future adapter needs a separate reviewed design for missing evidence.
3. Follow the [publication policy](api-policy.md#publication-decisions). The [WPdx provider agreement](https://www.waterpointdata.org/share-data/) describes CC BY 4.0 licensing for previously unpublished contributions. Obtain an explicit decision on rights, attribution and precise location disclosure before sharing anything. Keep the [manager export](../guide/field-guide.md#export-assets) private by default.

## Local adapter

Run `uv run pytest backend/registry/test_wpdx.py` from the repository root. The test compares candidate rows with the two synthetic visits above. No database, network connection or export permission is used by the mapper.

Call `registry.wpdx.rehearse` with one batch of typed visits from one provider and organization. Supply verified WGS84 coordinates, the local time with its confirmed offset and an explicit water observation. The caller must verify precision, vocabulary and identity before mapping. The adapter uses the local calendar date and preserves each distinct observation key.

A blank key stops the batch. Conflicting versions hold the entire key for review. Missing evidence holds the key with the first reason. Count candidate rows plus held keys plus extra occurrences of keys to reconcile the input total. Deduplication applies within one batch only. Persistent reconciliation and disclosure approval remain prerequisites for partner delivery.
