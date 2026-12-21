# Dependency and container review

## Findings on 21 December 2026

The Python audit reported no known advisories across 58 packages. The production frontend audit also reported none. The full frontend audit identified four moderate advisories through Workbox's build-time glob dependency. A targeted override for Workbox 7.4.1 selected glob 15.0.9 and removed the affected minimatch 10.2.6 path. The full audit then returned no findings. This crosses Workbox's declared major version range. Recheck the override when upgrading Workbox and remove it once upstream resolves the advisories. Verify precaching, offline reload and draft isolation after changes.

Trivy 0.77.0 scanned the Linux amd64 images locally. Counts represent package findings and may repeat advisory IDs. A listed fix means the advisory database names a fixed version. It does not establish availability in the image or whether a code path is reachable.

| PostgreSQL 17 image | Base | Critical (fix listed) | High (fix listed) | Medium | Low | Unknown |
| --- | --- | --- | --- | --- | --- | --- |
| PostGIS 3.5, digest prefix 01a6a70e41e6 | Debian 11.11, flagged end of support | 27 (6) | 331 (103) | 635 | 629 | 71 |
| PostGIS 3.6, digest prefix 1ac10b2551ba | Debian 13.7 | 6 (5) | 298 (197) | 480 | 437 | 90 |

**Release review remains open.** Keep both images confined to development with synthetic records. Prioritize the five critical findings with reported fixes, then the remaining critical finding and high findings. For each, record the affected package, available replacement, exposure, owner, deadline and retest outcome privately. Review updated upstream digests and repeat the scan. Neither a passing CI run nor an empty audit establishes deployment safety.

## Existing databases

The original Compose configuration retains the pinned PostgreSQL 17/PostGIS 3.5 image for existing volumes. The [first-run configuration](../development/setup.md#first-run) and CI select the PostgreSQL 18/PostGIS 3.7 overlay with a separate volume. PostgreSQL 18 stores data under a major-version-specific directory, so the overlay mounts its volume at `/var/lib/postgresql` and replaces the base configuration's nested mount. This selects a fresh database. Existing records require a separate migration. The PostGIS 3.6 image passed clean migrations and the backend suite in a disposable instance. [PR #50](https://github.com/snipher-marube/majinexa/pull/50) passed CI with the 3.7 image. The counts above describe the earlier scans. Consult the current CI job summary for the new image.

Preserve the original environment and volume. Before changing an existing installation, rehearse a logical backup and restore into an isolated project with a distinct port and volume. Check [PostGIS extension compatibility](https://postgis.net/docs/postgis_administration.html), [collation changes](https://www.postgresql.org/docs/17/sql-altercollation.html), record counts, geometry, permissions and rollback. Do not point a replacement image directly at the old volume.

## Repeat the checks

Use the locked [development environment](../development/setup.md) with Docker Compose, jq and Trivy 0.77.0. The image must already be available locally. The review reads image packages without mounting application data.

```sh
uv audit --locked
pnpm --dir frontend audit
docker compose config --images db
bash scripts/review-image.sh
```

CI runs the Python audit and checks frontend advisories at high severity or above. The [Trivy image scan](https://trivy.dev/docs/latest/references/configuration/cli/trivy_image/) reports aggregate counts in the job summary. Scan errors, missing OS inventory and an unknown or unsupported base fail the check. Image advisory counts require review separately. The CycloneDX inventory remains a separate artifact. Direct workflow actions and images are pinned. Check weekly update proposals and review transitive actions, runner tools and new image contents separately.
