# Offline first

Workbox precaches only the production HTML, entry scripts and CSS, icons and manifest. API responses, location data and the lazy MapLibre chunk stay outside this cache. The browser may evict the shell. The app needs an initial online load on HTTPS or loopback. No private browsing or storage guarantee is assumed.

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

## Session boundary

The browser offline event clears the in-memory query client and unmounts account forms and records. Reconnection mounts a new session query. A disconnected browser cannot terminate a server session. Browser connectivity signals are hints, and an unreachable server can still produce an ordinary request error. Do not treat this shell as an offline identity provider.

Dexie database majinexa-device version 1 stores only the selected language in preferences. The choice is shared across users of that browser profile. If storage is denied the tab can still switch languages. No background sync, draft storage, local account directory or protected map cache is enabled.
