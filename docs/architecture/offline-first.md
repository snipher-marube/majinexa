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

The browser offline event clears the in-memory query client and unmounts the ordinary account forms and records. Reconnection mounts a new session query. A disconnected browser cannot terminate a server session. Browser connectivity signals are hints, and an unreachable server can still produce an ordinary request error. Do not treat this shell as an offline identity provider.

Dexie database majinexa-device version 2 retains the language preference and adds a drafts table. The choice is shared across users of that browser profile. If storage is denied the tab can still switch languages. No background sync, local account directory or protected map cache is enabled.

## Field mode

Only an online manager may start field mode. The open tab retains an encryption-only Web Crypto key, the organization name and either a registration form or an inspection or breakdown form with up to 100 selected asset codes and UUIDs. The round list stays in memory. The current target must belong to that list. Switching targets replaces the form only after confirming any unsaved edits. A pending save disables switching. It stays mounted across connectivity changes. Saved entries are encrypted before the IndexedDB write. The form resets only after a successful write. Unsaved input can be lost if the browser terminates. Finish collection before sharing the device.

Review requires an online authorized manager for the original account and organization. A separate non-extractable key import permits decryption and re-encryption. Opening an editor carries only the chosen record and its review key into field mode. Hiding the tab closes the editor. A successful correction focuses the finish button, which references the visible save confirmation as its accessible description. Cancelling or finishing returns focus to main content. The queue stays closed until the next authorized review. See the [keyboard exercise](../development/accessibility.md#draft-review-and-correction). A failed integrity check leaves the damaged record on the device and does not prevent other records from being reviewed. Private records already displayed cannot be recalled remotely. Browser profiles, hostnames and ports use separate stores.

## Draft integrity and recovery

The form and validator share asset kinds and status choices. Before encryption and after authenticated decryption, require the eight registration fields as strings, enforce code and text limits, and check coordinate ranges. Review also checks the operation UUID, initialization vector, ciphertext type and UTF-8 decoding. Editable drafts wrap the fields and an editable flag inside the encrypted payload. The IndexedDB columns stay unchanged. Older clients cannot read the wrapper. Upgrade all tabs before collecting new drafts. Server validation and duplicate checks still apply.

Inspection and breakdown drafts encrypt the asset UUID, code and observation together. Validate the target and observation before encryption and again on review. Convert local observation time to UTC at capture. All three draft types share the same storage limit. Review requires the updated client. Older clients may classify inspection drafts as unverified.

Unverified rows in the current scope contribute to a warning count. Their contents stay hidden and the queue offers neither submission nor deletion for those rows. Recheck drafts clears the displayed list, requests fresh authorization and rereads the scoped records. A temporary key mismatch can resolve when the original key becomes available. This cannot repair corrupted ciphertext, recover evicted data or replace a permanently lost key. An operator should reconcile the register before any manual re-entry.

## Device limits

The provisional cap is 100 pending rows per account and organization in one browser profile and origin. Unreadable records count too. Existing records above the cap remain reviewable. Count and insert share one IndexedDB write transaction so simultaneous tabs cannot both claim the final slot. The counter is a snapshot on entry and save, not a live monitor. Browser quotas can interrupt collection earlier.

If a reviewed row is missing or its revision has changed when a send starts, the browser stops the batch before posting that row. It clears the displayed queue, selections and review key. Reopening requires fresh authorization. See [device reconciliation](../deployment/backup-recovery.md#reconcile-device-drafts-before-planned-rotation) for the limits of local retention.

The form clears only after commit. On quota failure, keep the tab open and free space without deleting site data. If a second tab filled the queue, send reviewed drafts from another tab under the same account, return to the unsaved form and retry. Unsaved form data exists only in memory.
