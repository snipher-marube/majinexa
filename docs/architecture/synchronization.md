# Synchronization

Persist an operation UUID before sending. Atomically record the result and mutation. Replay returns the same result. Reject stale revisions for human review and retry transient failures with backoff.

## First implemented operations

Asset creation and status updates accept optional UUID operation keys. The API checks current manager authority, serializes writes per organization and stores the response alongside the change in one transaction. The original response describes the committed write, so refresh before relying on current status. Different operations cannot share a key under the same actor and organization.

The browser keeps one key and its form values in memory while a submission is unresolved. An unchanged manual retry after a transport failure or 5xx reuses that key. Edited input starts a new operation. Dismissing the form, losing connectivity or reloading can discard the key. Field mode uses the separate persistent flow below.

## Manual registration queue

The UUID assigned before local encryption stays with the draft until successful submission or confirmed discard. A manual send supplies the original UUID and account identity. The API checks active manager access and current account before receipt lookup. A 201 response, including a replay, permits local deletion. If the browser closes after server commit but before deletion, retry the saved draft. Failed writes remain available for review. Check the register before discarding a duplicate. The browser still reloads register pages. Offline status editing and automatic uploads are disabled.

### Inspection and breakdown drafts

Send the observation payload to the original asset inspection or incident endpoint according to the encrypted draft type. Reject mixed category and condition fields. A new incident refreshes the incident history and register counts. It leaves asset status unchanged. Only the encrypted envelope holds the asset code and target UUID. The server checks the supplied owner against the current session, verifies manager access and scopes the operation to the asset. Refresh that inspection history after acceptance. Existing registration drafts require no migration.

## Incremental pulls and conflicts

The server scans up to 100 status events per page in ascending ID order. Registration writes the first event. The organization lock serializes event creation through commit. Keep this invariant for future writers. Results collapse repeated assets within a page and reflect current state, which may already include a later event. Upsert by asset ID and advance the cursor only after applying the page. Never infer deletions from missing assets. Deletion, boundary updates and direct database edits are outside this feed.

The browser sends the original updated_at string unchanged. After authorization and receipt lookup, compare it under the row lock. A stale write creates neither history nor receipt. On conflict the register closes the editor and refreshes so the manager can reopen the record and choose again.

## Reviewed upload retries

Selecting Send starts at most three POST attempts, each with a 15-second timeout. Transport errors, timeouts and HTTP 408, 500, 502, 503 or 504 allow another attempt after one second and then two seconds. Retry-After stops automatic retries. Other responses including 400, 403, 409 and 429 require manual review. Only 201 removes the local draft after sending.

Each attempt reuses the same request body, account, organization, CSRF token and operation UUID. Leaving the queue cancels further attempts. A cancelled request may already have committed, so retry from the same saved draft. Reloading or reconnecting never starts a send by itself.

Stop upload cancels an active request or clears the pending retry timer. An abort observed before accepting the response leaves the saved draft intact. A server write can still complete. When a 201 reaches the client but IndexedDB deletion fails, the browser refreshes the register and reports the cleanup problem separately. A manual replay uses the original UUID while the server retains the receipt.

## Upload dashboard

Counts are scoped to one authorized review in one tab. Only server acceptance followed by successful local deletion increments completion. Discarding a draft removes it from the queue without incrementing completion. Interrupted uploads stay pending. Cleanup failures and unreadable rows appear separately. A fresh review rebuilds the list from encrypted storage and resets outcome labels. No new history is persisted or shared between tabs.

## Selected batches

The browser takes a snapshot of checked, verified drafts in visible order. Each upload uses the existing endpoint and original operation UUID. A shared abort signal covers the current request, backoff and remaining work. HTTP 400 without Retry-After leaves the failed record available and permits the next upload. Other failures stop the sequence. Successful writes are independent transactions. There is no batch rollback.

Selection lives in review memory. Changing filters clears it. Unattempted drafts remain on the device. A stopped request can still commit, so reconcile it with the register and reuse the original UUID.

## Corrections before upload

Every edit preserves scope and operation UUID. A fresh AES-GCM IV doubles as a revision identifier. In one IndexedDB transaction compare scope and IV before replacing or deleting the row. A stale tab cannot send, overwrite or discard a newer correction.

Before each manual send, re-encrypt the validated fields without the editable wrapper and commit locally before POST. Bare records include older drafts with unknown upload history. Only a direct 400 without Retry-After on an editable draft, before any automatic retry, restores editability. A stopped request, lost response or failed cleanup leaves the record locked across reload. Replay the unchanged payload under its original UUID for reconciliation. The API and receipt schema are unchanged.

## Delayed retries

A matching receipt has no age limit in the current implementation. An authorized retry of the original registration, inspection or breakdown returns the saved response without refreshing the receipt creation time. Automatic retry backoff limits one upload attempt sequence. It leaves later manual retries possible.

The [restore rehearsal](../deployment/backup-recovery.md#drafts-after-a-restore) verifies original replies for registration, inspection and breakdown retries. A database restore can lose receipts created after its snapshot. Reconcile the register, restored history and devices before replaying uncertain operations. A missing receipt cannot establish that a write never succeeded. The [receipt review command](../deployment/backup-recovery.md#review-receipt-retention) measures receipt age without inspecting response contents.
