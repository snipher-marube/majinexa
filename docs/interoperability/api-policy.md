# API compatibility and publication

MajiNexa is a development preview. This policy guides changes to the documented [v1 API](api.md). An integration should record the exact Git revision it tested. No external support period, partner connection or public data release has been approved.

## What clients can rely on

The path prefix `/api/v1/` identifies the API family. The generated schema currently reports `info.version` as `1.0`. The separate `openapi` field identifies the schema format. Use the Git revision to distinguish builds that carry the same version label.

Keep the following behavior compatible within v1.

- Preserve documented paths, trailing slashes, HTTP methods, request defaults, successful response shapes and the meanings of HTTP status codes.
- Preserve identifier scope, units, nullability, [coordinate order](standards.md), reporting time boundaries and the meaning of each state. Keep a missing reading distinct from a measured zero.
- Preserve pagination links, cursor interpretation, retry behavior, revision checks and the scope of idempotency keys. Clients should follow the returned pagination links and store change cursors separately for each organization.
- Preserve role restrictions and field visibility. Test both allowed and denied requests. See [roles and accounts](../guide/roles.md) and [session setup](api.md#institutional-sessions).
- Treat [CSV headers and order, GeoJSON geometry and property names](api.md#asset-exports) as part of the exchange contract.

Clients should ignore unfamiliar optional JSON properties, use documented identifiers and handle unfamiliar states without assuming success. Avoid parsing human-readable errors, relying on JSON key order or inferring permissions from hidden browser controls.

## Classify a proposed change

| Example | Decision | Evidence for review |
| --- | --- | --- |
| Add an optional query filter | Compatible if omission preserves the old result | Run the previous request unchanged and test the new filter |
| Add an optional JSON property | Compatible after checking visibility and client parsing | Compare manager and viewer payloads with synthetic records |
| Add a response enum value | Potentially breaking for generated clients and exhaustive switches | Demonstrate safe handling by existing consumers or introduce a new version |
| Require a previously optional field, rename a route or change a decimal string to a number | Breaking | Keep the v1 representation and introduce the replacement separately |
| Change a report from UTC recording dates to local observation dates | Breaking even with identical JSON types | Test both sides of midnight and publish the new definition separately |
| Add a CSV column or change coordinate precision | Review as breaking for positional readers or geographic use | Preserve the old layout and review location disclosure |

For example, an order opened in January and completed in February contributes to February completions. Counting it in January instead changes the [institutional report](api.md#institutional-report) even if the schema diff is empty.

## Review a change

1. Identify the base and candidate Git revisions. In each configured checkout use the same [schema generation command](api.md#generate-the-contract), saving the results under distinct filenames.
2. Compare the files. Inspect changed paths, required fields, parameters, response codes, content types and component definitions. CI validates the generated schema. Reviewers still need to compare revisions and check behavior.
3. Replay representative old requests against the candidate with synthetic data. Include a viewer, a manager and an unrelated organization. For writes, repeat a successful operation and a conflicting retry. For feeds, resume at an existing cursor. Run the [relevant tests](../development/testing.md).
4. Include the classification, evidence, client impact and rollback plan in the PR. Update the API reference, examples and [changelog](https://github.com/snipher-marube/majinexa/blob/main/CHANGELOG.md) with the change.

### Migration and retirement

For an incompatible replacement, propose a new major route family such as `/api/v2/`. Keep v1 usable during migration. A proposal should identify affected clients, describe field mappings with before-and-after examples, explain how to reconcile pending writes, and state whether cursors can be reused. Test rollback without replaying completed writes.

Announce deprecation in the versioned handbook and changelog. Record the replacement, first affected revision, contact, migration instructions and proposed retirement date. Coordinate with affected operators before setting a date. Record migration evidence and the project owner's retirement decision before removal. No v1 retirement date is set.

If existing behavior discloses protected data or permits unauthorized access, prioritize containment. Follow the [private security process](https://github.com/snipher-marube/majinexa/blob/main/SECURITY.md), test the corrected access boundary and document client impact without publishing sensitive details.

## Publication decisions

| Material | Where it belongs | Review before release |
| --- | --- | --- |
| API reference and synthetic examples | Reviewed handbook and Read the Docs previews | Check examples, identifiers, metadata and links for real records, credentials and internal addresses |
| Generated OpenAPI file | Local build output or authenticated download | Before distributing a copy, record its revision, intended audience and reviewed operations. Check the artifact for embedded secrets and deployment details |
| Partner access | Explicitly approved institutional scope | Record the recipient, purpose, permitted operations, organization, retention and revocation plan before provisioning access |
| Asset files, reports and public datasets | Authorized recipients only until a separate publication decision | Obtain the data owner's decision on fields, precision, reuse terms, retention and withdrawal. Review [privacy](../security/privacy.md) and [exchange planning](integration-strategy.md) |

Publishing a reference grants no access to a running service. A manager's ability to download precise points grants no redistribution rights. Keep access approvals and real samples out of public PRs. Institutional commitments require explicit project owner approval under [project governance](https://github.com/snipher-marube/majinexa/blob/main/GOVERNANCE.md).
