# Deployment architecture

## Local topology

The browser uses Vite on loopback port 5173 or the production build preview on 4178. The proxy sends API traffic to Django on port 8000. Django connects to the Compose database using the host port in the repository environment. The container listens on 5432 internally. See [configuration](../deployment/local.md).

## Proposed hosted topology

The candidate Nginx configuration serves frontend/dist over HTTPS and sends `/api/` including viewer assets through a private Unix socket to Gunicorn. Nginx replaces the forwarded scheme and client address. Only the proxy may connect to the socket because Django trusts one proxy for login throttling. A [shared login limit](../deployment/production.md#shared-login-limit) applies across workers on the same Nginx instance before requests reach Gunicorn. PostgreSQL stays on a private network. Serve frontend and API on one origin, preserve the verified host and keep authenticated responses out of shared caches. Design separate access for migration jobs and routine application queries.

The repository’s development servers and preview artifact do not constitute a hosted deployment. Review [release criteria](../deployment/production.md) and [backup rehearsal](../deployment/backup-recovery.md) before selecting infrastructure.

## Image review

The development workflow reports advisory counts so remediation work can continue. The separate [release check](../security/dependencies.md#repeat-the-checks) rejects high and critical findings. Both inspect the same Compose service without mounting its data. Repeat the release check against the actual candidate before approval.

The [Alpine candidate](../security/dependencies.md#alpine-evaluation) uses disposable storage and a local image ID for both recovery and scanning. The default Compose topology remains unchanged.

Fresh Alpine rehearsal clusters use ICU for [sorting compatibility](../security/dependencies.md#sorting-and-extension-compatibility). The [preview workflow](../deployment/production.md#prepare-an-alpha-preview) separates read-only verification from an optional owner-triggered job with release write access.
