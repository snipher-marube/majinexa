# Api

Public GET /api/v1/health/ checks process availability. GET /api/v1/ready/ checks PostGIS and returns 503 on database failure. Probes must omit exception details.

## Institutional sessions

Authenticated GET /api/v1/organizations/ returns the caller's memberships as organization IDs and names. GET /api/v1/organizations/{organization_id}/units/ lists accessible units. Both use page numbers with 50 results per page. Foreign or revoked organization reads return 404. Anonymous requests return 403.

Managers can POST JSON to the units URL. Send the csrftoken cookie value from the organization list request as X-CSRFToken. A successful creation returns 201. Duplicate codes and invalid parents return 400. Viewer writes return 403.

```json
{"name":"North","code":"N01","level":"District","parent_id":null}
```

A session issuer and operator onboarding remain pending. Tests establish Django sessions directly. Keep institutional responses out of offline caches.
