# Offline first

Propose Dexie for pending edits and Workbox for static assets. Avoid caching authenticated responses. Warn before logout with unsent work and test eviction on low-storage devices.

## Offline map feasibility

A synthetic 0.2 degree rectangle can be evaluated without network requests. Run the following from the repository root.

```sh
uv run scripts/tile_budget.py 36.7 -1.4 36.9 -1.2 --max-zoom 17 --kib 30
```

| Zoom range | XYZ tiles | Estimated MiB |
| --- | ---: | ---: |
| 0–13 | 49 | 1.44 |
| 0–15 | 510 | 14.94 |
| 0–17 | 7,281 | 213.31 |

These estimates assume 30 KiB per tile. Actual tile sizes, storage overhead, eviction and transfer reliability have not been measured on field devices. The calculator covers a single non-wrapping rectangle within Web Mercator. It downloads nothing.

Start offline work with a cached application shell and a coordinate-only view. Defer background packs until licence terms permit storage and a device test confirms quota, integrity, update size and account separation. A zoom 15 cap is a pilot candidate only. The current service requires connectivity.
