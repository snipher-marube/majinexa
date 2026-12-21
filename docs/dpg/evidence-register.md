# Evidence register

The [assessment](compliance-matrix.md) reviewed [MajiNexa 0c0b156](https://github.com/snipher-marube/majinexa/tree/0c0b1569d904d9b8a342cd430e64d16bd65a0836) on 21 December 2026. The links in this table point to that snapshot. Follow the [readiness plan](readiness.md) for outstanding checks.

| ID | Material | What it establishes |
| --- | --- | --- |
| E01 | [Repository licence](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/LICENSE) | Published project terms |
| E02 | [Setup](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/docs/development/setup.md) and [architecture](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/docs/architecture/overview.md) | Installation instructions and system boundaries |
| E03 | [Testing](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/docs/development/testing.md) and [journal](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/docs/project/development-journal.md) | Commands and historical engineering results |
| E04 | [API](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/docs/interoperability/api.md) and [sample boundary](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/docs/examples/sample-boundary.geojson) | Documented local exchange formats |
| E05 | [Threat model](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/docs/security/threat-model.md) and [data protection review](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/docs/security/data-protection.md) | Data inventory and proposed exercises. Qualified review and deployment evidence pending |
| E06 | [Field guide](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/docs/guide/field-guide.md) and [Kiswahili guide](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/docs/guide/kiswahili.md) | Bilingual task instructions and [sign-in accessibility checks](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/docs/development/accessibility.md). Physical device review pending |
| E07 | [Pilot proposal](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/docs/institutional-co-design/pilot-strategy.md) | Evaluation design only |
| E08 | [Dependency and image review](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/docs/security/dependencies.md) | Local audit results. Historical scan results. Review the current image separately |
| E09 | [Backup and restore results](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/docs/deployment/backup-recovery.md#measured-results) | Synthetic upgrade and rollback. Independent deployment-scale verification pending |
| E10 | [Vision](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/docs/project/vision.md) and [workflow acceptance criteria](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/docs/project/requirements.md) | Intended water service contribution and synthetic scenarios |
| E11 | [Governance](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/GOVERNANCE.md), [conduct](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/CODE_OF_CONDUCT.md) and [security](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/SECURITY.md) | Maintainer authority and reporting guidance. No verified rights holder or monitored reporting service established here |
| E12 | [Python manifest](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/pyproject.toml), [web manifest](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/frontend/package.json), [database](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/compose.yaml), [overlay](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/compose.postgis36.yaml) and [map](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/frontend/src/AssetMap.tsx) | Declared dependencies and optional basemap behavior |
| E13 | [Registry tests](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/backend/registry/test_assets.py), [transfer implementation](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/backend/registry/portability.py) and [summary controls](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/backend/registry/management/commands/publication.py) | Scoping, formats, approval and withdrawal behavior |
| E14 | [Record fields](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/backend/registry/models.py), [assignment workflow](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/backend/registry/assignments.py) and [roles](https://github.com/snipher-marube/majinexa/blob/0c0b1569d904d9b8a342cd430e64d16bd65a0836/docs/guide/roles.md) | Where people can share text or direct work to another member |

## Reproduce the technical evidence

Follow [local setup](../development/setup.md) with synthetic data in an isolated development environment. Run the [backend checks](../development/testing.md#backend-and-documentation). Use these focused tests to inspect selected claims.

```sh
uv run --locked pytest -q backend/registry/test_assets.py -k 'boundary_exchange or register_exports or publication_controls or portable_archive or assignment_history'
uv run --locked backend/manage.py spectacular --validate --fail-on-warn --file /tmp/majinexa-dpg.yml
make docs-check
```

Check the test assertions as well as the exit code. In particular, compare manager and viewer visibility, verify that withdrawal blocks a saved link and inspect the fields included in each export. Use [synthetic examples](../guide/examples.md) for public demonstrations. Record the revision and test environment for every rerun.

For a formal review, pin each item to a release or commit. Add a reviewer, date, outcome, limitations and next review date. Keep private field evidence in an approved controlled store.
