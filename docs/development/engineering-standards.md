# Engineering standards

Keep Python dependencies in pyproject.toml and uv.lock. Keep browser dependencies in frontend/package.json and pnpm-lock.yaml. Use the [setup baseline](setup.md) and [CI checks](testing.md) to verify changes.

## Review checklist

- Derive organization access from the current session. Exercise a viewer, an unrelated organization and a revoked user.
- Validate input before mutation. Keep audit history and retry receipts in the same transaction as the write. Test rollback and stale requests.
- Document changes to API fields, units, error responses, client caches and migration impact. Test an older record as well as a new one.
- Keep labels in English and Kiswahili. Exercise long text, empty lists, keyboard focus, interrupted requests and narrow screens.
- Exclude secrets, personal identifiers and private coordinates from fixtures, screenshots and logs.
- For a draft storage change, preserve existing encrypted records and test upgrade, account switching and quota failure.

Use `make docs` to preview the handbook locally. Edit Markdown under docs, add new pages to mkdocs.yml and run `uv run mkdocs build --strict`. Generated site files stay out of Git.
