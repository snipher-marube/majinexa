# Contributing to MajiNexa

Read [AGENTS.md](AGENTS.md), [project status](PROJECT_STATUS.md) and the [backlog](TASKS.md). Follow the [code of conduct](CODE_OF_CONDUCT.md). Report sensitive issues [privately](SECURITY.md).

1. Start from current main on a focused branch. Follow [local setup](docs/development/setup.md) and work with synthetic data.
2. State the user action and expected result. Describe affected roles, offline behavior, migration impact and any change to stored data.
3. Add regression coverage and run the [relevant checks](docs/development/testing.md). For permission changes, test both permitted and denied requests.
4. Update the relevant handbook pages and project trackers. Record architectural decisions under docs/adr. Preview with `make docs` and validate with `uv run mkdocs build --strict`.
5. Submit a conventional commit and pull request against main. Include test results, known limitations and any upgrade instructions. Leave the merge decision to the repository owner.

For API or exchange changes, follow the [compatibility review](docs/interoperability/api-policy.md#review-a-change). Include the affected client behavior, base and candidate revisions, classification, tests and migration or rollback steps in the PR.

For documentation-only work, verify commands and links and make proposed workflows explicit. Preserve dated records when current behavior supersedes them.
