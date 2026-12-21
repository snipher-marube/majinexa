# Dependency and container review

## Findings on 21 December 2026

The Python audit reported no known advisories across 58 packages. The production frontend audit also reported none. The full frontend audit identified four moderate advisories through Workbox's build-time glob dependency. A targeted override for Workbox 7.4.1 selected glob 15.0.9 and removed the affected minimatch 10.2.6 path. The full audit then returned no findings. This crosses Workbox's declared major version range. Recheck the override when upgrading Workbox and remove it once upstream resolves the advisories. Verify precaching, offline reload and draft isolation after changes.

Trivy 0.77.0 scanned the Linux amd64 images locally. Counts represent package findings and may repeat advisory IDs. A listed fix means the advisory database names a fixed version. It does not establish availability in the image or whether a code path is reachable.

| PostgreSQL 17 image | Base | Critical (fix listed) | High (fix listed) | Medium | Low | Unknown |
| --- | --- | --- | --- | --- | --- | --- |
| PostGIS 3.5, digest prefix 01a6a70e41e6 | Debian 11.11, flagged end of support | 27 (6) | 331 (103) | 635 | 629 | 71 |
| PostGIS 3.6, digest prefix 1ac10b2551ba | Debian 13.7 | 6 (5) | 298 (197) | 480 | 437 | 90 |

## PostgreSQL 18 candidate comparison

Trivy 0.77.0 used the same 21 December 2026 13:07 UTC database for both Linux amd64 PostGIS 3.7 images on Debian 13.8. Counts include repeated package findings.

| Digest prefix | Critical (fix listed) | High (fix listed) | Medium | Low | Unknown |
| --- | --- | --- | --- | --- | --- |
| Previous 7ef5be7f9886 | 2 (1) | 146 (43) | 356 | 442 | 34 |
| Updated 5444531ee802 | 2 (1) | 132 (29) | 318 | 417 | 34 |

**Release remains blocked.** The updated development pin passed a disposable PostgreSQL 17 restore into 18.7 and rollback to a clean 17 instance. Keep records synthetic. The release owner should assign private review of both critical findings first, then the high findings. Record package, exposure, replacement, deadline and retest evidence. Repeat the comparison when upstream publishes fixes.

## Alpine evaluation

Run `make alpine-recovery-check` with the same tools as the [image review](#repeat-the-checks) and a local Linux Docker builder. CI runs this separately from the Debian checks. The [Dockerfile](https://github.com/snipher-marube/majinexa/blob/main/deploy/database/Dockerfile) pins the upstream PostGIS 18-3.7 Alpine base, upgrades Alpine packages and replaces gosu with su-exec for the transition to the postgres user. The build needs repository access. Package updates vary over time, so retain the exact tested image ID and repeat checks after every rebuild.

On 21 December 2026 the upstream Alpine image had one critical and 38 high findings. Package updates left one critical and 29 high findings in the Go runtime bundled with gosu. Trivy 0.77.0 reported no matching advisories for the rebuilt Linux amd64 candidate ad493f035815. The check confirmed the PostgreSQL process ran as the non-root postgres user and the same image passed synthetic restore and all 67 backend tests locally.

Scanner coverage differs by distribution and packaging. Verify source-built PostgreSQL and PostGIS independently. Before adoption test collation, multilingual sorting, extensions, performance and full application compatibility. The candidate is local to each builder. The default Debian image remains blocked.

## Existing databases

The original Compose configuration retains the pinned PostgreSQL 17/PostGIS 3.5 image for existing volumes. The [first-run configuration](../development/setup.md#first-run) and CI select the PostgreSQL 18/PostGIS 3.7 overlay with a separate volume. PostgreSQL 18 stores data under a major-version-specific directory, so the overlay mounts its volume at `/var/lib/postgresql` and replaces the base configuration's nested mount. This selects a fresh database. Existing records require a separate migration. The PostGIS 3.6 image passed clean migrations and the backend suite in a disposable instance. [PR #50](https://github.com/snipher-marube/majinexa/pull/50) passed CI with the 3.7 image. Consult the latest CI job summary for updated counts.

Preserve the original environment and volume. Before changing an existing installation, rehearse a logical backup and restore into an isolated project with a distinct port and volume. Check [PostGIS extension compatibility](https://postgis.net/docs/postgis_administration.html), [collation changes](https://www.postgresql.org/docs/17/sql-altercollation.html), record counts, geometry, permissions and rollback. Do not point a replacement image directly at the old volume.

## Repeat the checks

Use the locked [development environment](../development/setup.md) with Docker Compose, jq and Trivy 0.77.0. The image must already be available locally. The review reads image packages without mounting application data.

```sh
uv audit --locked
pnpm --dir frontend audit
docker compose config --images db
bash scripts/review-image.sh
make release-image-check
```

Both commands inspect the image selected by Compose. For the PostgreSQL 18 candidate, set `export COMPOSE_FILE=compose.yaml:compose.postgis36.yaml` in the review shell on Linux. Confirm the digest with `docker compose config --images db` before running either check. The Make target exits unsuccessfully for any high or critical finding, including those with no listed fix. Run `bash scripts/test-review-image.sh` to verify the policy with synthetic reports.

CI runs the Python audit and checks frontend advisories at high severity or above. The [Trivy image scan](https://trivy.dev/docs/latest/references/configuration/cli/trivy_image/) reports aggregate counts in the job summary. Scan errors, missing OS inventory and an unknown or unsupported base fail the check. Image advisory counts require review separately. The CycloneDX inventory remains a separate artifact. Direct workflow actions and images are pinned. Check weekly update proposals and review transitive actions, runner tools and new image contents separately.

### Sorting and extension compatibility

The initial Alpine default sorted Āthi after Ziwa. The Debian source sorted Āthi first. Fresh candidate clusters now initialize with the ICU provider and locale und. Both PostgreSQL 18 builds matched the source on nine mixed-case, accented and punctuated sample names, lowercase conversion and explicit ICU ordering. Recovery requires all source extensions including PostGIS and PL/pgSQL. Rollback repeats those checks.

This sample cannot establish every language or pagination order. Check representative deployment records before migration. Initialization flags only affect fresh clusters. Existing volumes and the default Compose selection are unchanged.
