# Engineering standards

Keep Python dependencies in pyproject.toml and uv.lock. Keep browser dependencies in frontend/package.json and pnpm-lock.yaml. Use the [setup baseline](setup.md) and [CI checks](testing.md) to verify changes.

## Review checklist

- Derive organization access from the current session. Exercise a viewer, an unrelated organization and a revoked user.
- Validate input before mutation. Keep audit history and retry receipts in the same transaction as the write. Test rollback and stale requests.
- Document changes to API fields, units, error responses, client caches and migration impact. Test an older record as well as a new one.
- Keep labels in English and Kiswahili. Exercise long text, empty lists, keyboard focus, interrupted requests and narrow screens.
- Exclude secrets, personal identifiers and private coordinates from fixtures, screenshots and logs.
- For a draft storage change, preserve existing encrypted records and test upgrade, account switching and quota failure.

Use `make docs` to preview the handbook locally. Edit Markdown under docs, add new pages to mkdocs.yml and run `make docs-check`. Generated site files stay out of Git.

## Handbook contributions

Start each procedure with the role, prerequisites and expected outcome. Use the exact labels readers see in the application. Give an example with fictional data, explain the result and link to the next task. Keep measurements, dates, coordinate order and organization scope explicit. Mark decisions that still require field validation.

The handbook follows the [field register palette](https://github.com/snipher-marube/majinexa/blob/main/frontend/unslop.palette.json) and [style settings](https://github.com/snipher-marube/majinexa/blob/main/frontend/unslop.style.json). Use navy for navigation, water blue for links and the survey contours on the home page. Keep body copy in system fonts. Prefer text links and comparison tables that remain usable on a phone.

Check a narrow screen and a desktop, follow links from a nested page, try a search in each language and open an example download. Review the [hosted preview](../deployment/read-the-docs.md#review-a-pull-request) before merging.
