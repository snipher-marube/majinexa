# Your first API request

Use this exercise to check the connection and read records without changing the register. The examples assume the [local app](../development/setup.md) is running on port 5173. The published handbook cannot connect to your database.

## Check the service

Run these commands from a terminal on the development machine.

```sh
curl -fsS http://127.0.0.1:5173/api/v1/health/
curl -fsS http://127.0.0.1:5173/api/v1/ready/
```

Expect `{"status":"ok"}` followed by `{"status":"ready"}`. The first checks Django. The second queries PostGIS. If they differ, follow the [operational checks](../deployment/operations.md).

## Read the register with Swagger

1. [Sign in](http://127.0.0.1:5173/) with an issued local account. Open **API documentation** below **Members** and select [Swagger UI](http://127.0.0.1:5173/api/docs/).
2. Expand `GET /api/v1/organizations/`. Choose **Try it out**, then **Execute**. Locate your organization in `results`. Check the role and copy its `id`.
3. Open `GET /api/v1/organizations/{organization_id}/assets/`. Paste the UUID into **organization_id**. Leave filters empty and execute. Compare `count` with the unfiltered register. Follow `next` when there is another page.
4. Select an asset's `id` and request `GET /api/v1/organizations/{organization_id}/assets/{asset_id}/history/`. Compare the entries with the status history on the asset row.

The following example is a synthetic organization list. Substitute the UUID returned by your own session.

```json
{
  "count": 1,
  "next": null,
  "previous": null,
  "results": [
    {
      "id": "9d0f5b0c-6a7f-4d46-a39f-38fc8e033b7a",
      "name": "Example Water",
      "role": "viewer"
    }
  ]
}
```

## If the result is unexpected

| Result | Check |
| --- | --- |
| Empty organization list | Ask the manager to verify your current grant |
| Empty asset list | Check the organization and filters. A new register starts empty |
| 403 on a protected read | Sign in again using the same hostname. Cookies differ between localhost and 127.0.0.1 |
| 404 for an organization or asset | Copy the identifiers again from the current session. Access may have changed |
| 503 from readiness | Check the database service, port and credentials |

## Continue with the contract

Use [ReDoc](http://127.0.0.1:5173/api/redoc/) for browsing or [download OpenAPI](api.md#interactive-documentation) from the same session. Importing a schema into another client does not sign it in. Before sending writes, review [CSRF and session setup](api.md#sign-in-sequence), [retry behavior](api.md#retrying-asset-writes) and [compatibility](api-policy.md). Swagger executes live requests.
