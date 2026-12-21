# Threat model

A stolen shared device may expose queued edits. Minimize retained data and isolate sessions. Test account switching offline. Reject client-supplied organization authority.

Local accounts use Django password validation and session authentication. Anonymous login attempts are throttled at ten per minute per direct peer using process-local cache. Forwarded IP headers are ignored. A reverse proxy can collapse users into one bucket and multiple workers have independent counters. Before production, configure trusted proxy handling, shared rate controls, HTTPS-only cookies and a reviewed recovery procedure. A shared operating system login weakens provisioning attribution. Never log credentials or store them for offline sync.

A compromised host operator can misuse recovery authority. Use individually attributable host logins and verify requests independently. Operator identity comes from the local operating system account. Keep recovery authority separate from organization manager roles. No public reset endpoint is enabled. Password replacement prevents subsequent authenticated requests using old Django sessions but cannot erase already displayed data on disconnected devices.

## Device drafts

AES-GCM protects saved registration fields using a fresh 96-bit IV per draft and binds the operation UUID and account/organization scope as authenticated data. Scope identifiers, IVs, operation IDs and counts are visible in local storage. The server derives key material per account and organization using Django salted_hmac with a dedicated domain and SHA-256. A changed DJANGO_SECRET_KEY can strand unsent drafts. Reconcile all devices before rotation and design a reviewed key migration policy before deployment.

This does not protect against malicious same-origin scripts, a compromised device or an active authorized session. Revocation blocks new key retrieval and upload. A later grant to the same identity in the same organization restores access. Device eviction or clearing site data may permanently remove drafts. No remote erase or backup is implemented.

A hidden page closes draft review, invalidates outstanding review results and aborts pending uploads. A server write may already have committed. Reopening review requires an online authorization check. This reduces accidental exposure on a shared screen. It does not lock the device, erase browser memory or hide unsaved field input when returning to capture mode. Finish collection and sign out before handover. The provisional 100-row cap limits ordinary collection per scope. It cannot guarantee space, retention or protection against device eviction.

Evidence is visible to current organization members. The API rejects file uploads on report creation and does not dereference record codes. The code pattern cannot prevent personal identifiers, so operators must avoid them. Observations and their write receipts can both retain these values. Review retention and access before field use. Media storage and sharing require separate design.

## Institutional sign-in

A reused email could link a new employee to a former manager's account. Provider suspension could also leave local sessions active. The [federation assessment](../interoperability/identity.md) sets out proposed identity checks and revocation tests. Federation remains disabled.
