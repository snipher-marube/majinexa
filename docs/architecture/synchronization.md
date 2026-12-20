# Synchronization

Persist an operation UUID before sending. Atomically record the result and mutation. Replay returns the same result. Reject stale revisions for human review and retry transient failures with backoff.

## First implemented operations

Asset creation and status updates accept optional UUID operation keys. The API checks current manager authority, serializes writes per organization and stores the response alongside the change in one transaction. The original response describes the committed write, so refresh before relying on current status. Different operations cannot share a key under the same actor and organization.

The browser keeps one key and its form values in memory while a submission is unresolved. An unchanged manual retry after a transport failure or 5xx reuses that key. Edited input starts a new operation. Dismissing the form, losing connectivity or reloading can discard the key. Stale-write protection remains future work. Field mode uses the separate persistent flow below.

## Manual registration queue

The UUID assigned before local encryption stays with the draft until successful submission or confirmed discard. A manual send supplies the original UUID and account identity. The API checks active manager access and current account before receipt lookup. A 201 response, including a replay, permits local deletion. If the browser closes after server commit but before deletion, retry the saved draft. Failed writes remain available for review. Check the register before discarding a duplicate. No automatic upload, offline status editing or incremental pull is active.
