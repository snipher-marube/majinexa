# Synchronization

Persist an operation UUID before sending. Atomically record the result and mutation. Replay returns the same result. Reject stale revisions for human review and retry transient failures with backoff.

## First implemented operations

Asset creation and status updates accept optional UUID operation keys. The API checks current manager authority, serializes writes per organization and stores the response alongside the change in one transaction. The original response describes the committed write, so refresh before relying on current status. Different operations cannot share a key under the same actor and organization.

The browser keeps one key and its form values in memory while a submission is unresolved. An unchanged manual retry after a transport failure or 5xx reuses that key. Edited input starts a new operation. Dismissing the form, losing connectivity or reloading can discard the key. Persistent offline drafts and stale-write protection remain future work.
