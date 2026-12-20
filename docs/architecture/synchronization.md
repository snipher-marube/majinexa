# Synchronization

Persist an operation UUID before sending. Atomically record the result and mutation. Replay returns the same result. Reject stale revisions for human review and retry transient failures with backoff.
