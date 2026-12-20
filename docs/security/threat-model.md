# Threat model

A stolen shared device may expose queued edits. Minimize retained data and isolate sessions. Test account switching offline. Reject client-supplied organization authority.

Local accounts use Django password validation and session authentication. Anonymous login attempts are throttled at ten per minute per direct peer using process-local cache. Forwarded IP headers are ignored. A reverse proxy can collapse users into one bucket and multiple workers have independent counters. Before production, configure trusted proxy handling, shared rate controls, HTTPS-only cookies and a reviewed recovery procedure. A shared operating system login weakens provisioning attribution. Never log credentials or store them for offline sync.

A compromised host operator can misuse recovery authority. Use individually attributable host logins and verify requests independently. Operator identity comes from the local operating system account. Keep recovery authority separate from organization manager roles. No public reset endpoint is enabled. Password replacement prevents subsequent authenticated requests using old Django sessions but cannot erase already displayed data on disconnected devices.
