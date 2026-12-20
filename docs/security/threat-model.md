# Threat model

A stolen shared device may expose queued edits. Minimize retained data and isolate sessions. Test account switching offline. Reject client-supplied organization authority.

Local accounts use Django password validation and session authentication. Anonymous login attempts are throttled at ten per minute per direct peer using process-local cache. Forwarded IP headers are ignored. A reverse proxy can collapse users into one bucket and multiple workers have independent counters. Before production, configure trusted proxy handling, shared rate controls, HTTPS-only cookies and a reviewed recovery procedure. A shared operating system login weakens provisioning attribution. Never log credentials or store them for offline sync.
