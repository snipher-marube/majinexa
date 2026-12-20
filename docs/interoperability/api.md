# Api

Public GET /api/v1/health/ checks process availability. GET /api/v1/ready/ checks PostGIS and returns 503 on database failure. Probes must omit exception details.

## Institutional sessions

Authenticated GET /api/v1/organizations/ returns the caller's memberships as organization IDs and names. GET /api/v1/organizations/{organization_id}/units/ lists accessible units. Both use page numbers with 50 results per page. Foreign or revoked organization reads return 404. Anonymous requests return 403.

Managers can POST JSON to the units URL. Send the csrftoken cookie value from the organization list request as X-CSRFToken. A successful creation returns 201. Duplicate codes and invalid parents return 400. Viewer writes return 403.

```json
{"name":"North","code":"N01","level":"District","parent_id":null}
```

Keep institutional responses out of offline caches.

GET /api/v1/session/csrf/ sets the CSRF cookie. Send username and password to POST /api/v1/session/login/ with X-CSRFToken. Re-read the cookie after sign-in as Django rotates it. GET /api/v1/session/ returns user_id or 403. DELETE /api/v1/session/ requires the current token and invalidates the session, returning 204. Sessions expire after eight hours or browser close under the configured policy.

GET /api/v1/organizations/{organization_id}/membership-events/ returns paginated newest-first membership history to active managers. Viewers and outsiders receive 404. A null actor_id on provision denotes an operator command. The host login stays out of the response.

## Membership administration

Organization list entries now include the caller's role. Only active managers may access /api/v1/organizations/{organization_id}/memberships/. All writes require session CSRF protection. Responses prohibit caching.

| Method | Path relative to memberships/ | Request and result |
| --- | --- | --- |
| GET | collection | Page of up to 50 grants with id, user_id and role |
| POST | collection | Supply an existing active user_id UUID and role (viewer or manager). Returns 201. |
| PATCH | {id}/ | Supply role. Returns the current grant. Use the returned ID for future writes. |
| DELETE | {id}/ | Revoke this grant only. Returns 204. |

Invalid roles, duplicate grants and unavailable accounts return 400. Managers cannot edit or remove themselves (403). Foreign organizations, nonmanager access and stale grant IDs return 404. Refetch after a change or uncertain network outcome.

GET /api/v1/session/activity/ requires an authenticated session. It returns up to 50 events per page, newest first, scoped to the caller even for managers. Each item contains action (sign_in, sign_out or recovery) and created_at. Operator names and other users are excluded. Responses prohibit caching.
