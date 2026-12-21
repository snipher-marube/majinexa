# Integration strategy

For institutional sign-in, review the [identity federation assessment](identity.md) before requesting any provider access.

WPDx, Kenya WARIS and mWater are candidates for discovery. The application has no configured connection or data-sharing agreement with them.

Start with the [WPdx compatibility assessment](wpdx.md) for field decisions and synthetic cases. The current exports lack explicit water presence at the time of a visit.

## Evaluate one exchange

1. Identify the data owner, intended recipient, permitted use, update schedule and deletion responsibilities.
2. Obtain an approved schema description and synthetic sample. Compare identifier stability, coordinates, status meanings and observation time.
3. Define how to handle collisions, unknown categories, changed records, rejected rows and retries. Keep original values available for review.
4. Rehearse a small import in an isolated organization. Repeat it to check duplicates. Compare counts, location precision, permission failures and round-trip meaning.
5. Obtain a publication decision separately from the import decision. An authenticated API grant alone does not establish authority to redistribute records.

Review the [compatibility and publication policy](api-policy.md) before planning access. Current exchange options include the [application API](api.md), [boundary profile](standards.md) and [filtered asset exports](api.md#asset-exports).
