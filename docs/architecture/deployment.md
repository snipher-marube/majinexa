# Deployment architecture

## Local topology

The browser uses Vite on loopback port 5173 or the production build preview on 4178. The proxy sends API traffic to Django on port 8000. Django connects to the Compose database using the host port in the repository environment. The container listens on 5432 internally. See [configuration](../deployment/local.md).

## Proposed hosted topology

A candidate design places a TLS reverse proxy in front of built static assets and a private Django application service. PostgreSQL stays on a private network. Serve frontend and API on one origin, preserve the verified host and keep authenticated responses out of shared caches. Design separate access for migration jobs and routine application queries.

The repository’s development servers and preview artifact do not constitute a hosted deployment. Review [release criteria](../deployment/production.md) and [backup rehearsal](../deployment/backup-recovery.md) before selecting infrastructure.
