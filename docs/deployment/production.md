# Production readiness review

**Production deployment on hold · 21 December 2026.** Use synthetic data only. The local HTTPS rehearsal passed with a temporary certificate and disposable PostgreSQL 18. It covered the frontend shell, database readiness, secure CSRF and session cookies, manager login, organization isolation and logout. The hosting environment and release procedure still need approval.

## What a merge produces

The first public prerelease [v0.1.0-alpha.1](https://github.com/snipher-marube/majinexa/releases/tag/v0.1.0-alpha.1) was published on 21 December 2026 for evaluation with synthetic data. The [CI workflow](https://github.com/snipher-marube/majinexa/actions/workflows/check.yml) uploads a preview containing the built web client, handbook and CycloneDX inventory. Read the Docs publishes documentation independently. Neither process publishes an application version or deploys a service.

## Prepare an alpha preview

Open a successful Foundation run and download **alpha-preview** under Artifacts. Extract the ZIP and run `sha256sum -c SHA256SUMS` in its directory. Check NOTES.md against the run commit. The bundle contains tracked source, built frontend and handbook archives, the API schema, CycloneDX inventory, changelog and notes. Checksums detect damaged files. Verify provenance separately before distribution.

The next preview build uses `v0.1.0-alpha.2`. A build number alone does not indicate publication. Update PREVIEW_VERSION and CHANGELOG.md together through review before preparing each new alpha. The current workflow accepts positive alpha numbers for 0.1.0 only.

1. The repository owner selects **Actions → Foundation → Run workflow**, chooses main and enables **Prepare an unpublished alpha draft from main**.
2. After verification, a separate job downloads the same run's bundle, verifies checksums and commit, checks for existing releases and creates a [draft prerelease](https://cli.github.com/manual/gh_release_create). Ordinary pushes and pull requests skip this job.
3. Review the assets and update the draft notes with changes, known limitations and migration instructions. If the version already exists, review the existing draft or increment the version through a PR. Publication stays manual.

For a future release, identify the exact commit, record migration and rollback evidence, run the image check against the chosen digest and resolve the blockers below. Obtain explicit owner approval before tagging or publishing. Record the version, checksums, supported upgrade paths and known limitations in release notes. Deployment needs separate authorization.

## Reproduce the candidate configuration

Build the frontend with `pnpm --dir frontend build` after installing locked dependencies. Use a dedicated service account and inject these settings through the service environment. Production ignores the repository .env file.

| Variable | Required value |
| --- | --- |
| DJANGO_PUBLIC_HOST | One DNS name such as water.example.org, without scheme, port or wildcard |
| DJANGO_SECRET_KEY | Fresh secret from a secret manager, at least 50 characters. Keep it stable across workers and restarts |
| DB_USER and POSTGRES_PASSWORD | Dedicated application login and its password for database majinexa. Deny schema ownership, role creation and superuser privileges |
| DB_HOST | Database DNS name with a trusted CA in the service account's ~/.postgresql/root.crt, or an absolute private Unix socket directory |
| DB_PORT | Optional, defaults to 5432 |

Network connections use [PostgreSQL verify-full](https://www.postgresql.org/docs/18/libpq-ssl.html). Test rejection of a mismatched certificate on the target network. The rehearsal used a local socket. Have the database operator install PostGIS, run migrations with separate credentials and grant only required table and sequence access.

From the repository root run the following in an isolated staging environment after preparing a private runtime directory shared with the Nginx group.

```sh
make deploy-check
uv run --locked gunicorn --chdir backend --umask 007 --bind unix:/run/majinexa/gunicorn.sock config.wsgi:application
```

The check evaluates [Django deployment settings](https://docs.djangoproject.com/en/5.2/howto/deployment/checklist/) without verifying connectivity. CI uses synthetic values. Two checks are explicitly silenced, security.W005 and security.W021. HSTS applies for 300 seconds to this host only. Require domain owner review before extending the duration, including subdomains or requesting preload.

Adapt the [Nginx example](https://github.com/snipher-marube/majinexa/blob/main/deploy/nginx.conf) inside the http block on a dedicated host. Replace the hostname throughout, point to the certificate chain, key and built frontend, then run `nginx -t`. Restrict socket access to the service and proxy. Direct requests could forge proxy headers. Verify HTTP redirects to the fixed origin and unknown HTTPS hosts are rejected. Check /api/v1/ready/ returns 200, then repeat login, organization isolation and logout in a clean browser. After logout the organization endpoint must return 403.

## Shared login limit

The [Nginx request limiter](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html) uses a shared memory zone across workers on one proxy. Each connecting IP address can send ten login POSTs immediately when idle. Capacity returns at an average of ten requests per minute. Excess requests receive HTTP 429. Both successful and failed submissions count. Django also applies its own process-local throttle and may require a longer wait.

Run `make login-limit-check` on Linux with Nginx and OpenSSL available. The test uses a temporary certificate, loopback HTTPS and a stub API. It checks that two workers share the same limit, unrelated requests still pass and capacity returns. No accounts are required.

Test field offices sharing one public address before choosing final limits. Multiple proxy instances have independent counters. A load balancer in front of this configuration would become the connecting address. Review trusted proxy configuration and aggregate limits before adding one.

## Open release blockers

Run `make release-image-check` against the [selected Compose image](../security/dependencies.md#repeat-the-checks). Record the digest, platform, scan date and result. Any high or critical finding blocks release, including findings without a listed fix. A passing scan covers only this image and the current advisory database.

The release owner must first resolve or formally assess the [outstanding image advisories](../security/dependencies.md) against the exact candidate. The operations owner must verify login limits on the target network, configure monitoring with sensitive request data excluded and verify certificate renewal. Django's default throttle cache is process-local. The sample disables HTTPS access logging.

| Review area | Evidence to obtain before release |
| --- | --- |
| Runtime | Reproducible release artifact, application server configuration, restricted hosts and verified TLS proxy behavior |
| Identity | Named provisioning operators, tested account recovery, review of inactive grants and shared-device handling |
| Database | Restricted runtime role, migration rehearsal, capacity plan and a timed isolated restore |
| Browser | Session and CSRF tests under the final origin, service worker upgrade test, draft reconciliation and device-loss plan |
| Information governance | Documented purposes, coordinate access, retention decisions, incident reporting route and responsible reviewers |
| Operations | Named support cover, health monitoring, release approval, rollback rehearsal and escalation contacts |

## Release decision

Record the candidate commit and the reviewer for each item. A successful CI run establishes checks on that commit. It cannot establish field readiness, restore performance or institutional approval. Before a rollback, reconcile schema compatibility, outstanding device drafts and writes accepted since the previous release. See [operations](operations.md).
