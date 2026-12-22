# Publish on Read the Docs

This configuration publishes the **handbook only**. The application, database and user accounts run separately. You do not need to supply Django secrets, database credentials or a frontend build.

The [live handbook](https://majinexa.readthedocs.io/en/latest/) uses the `majinexa` project. To check a publication, open the site while signed out, follow a nested link and verify a change from the expected commit. For example, the [draft correction instructions](https://majinexa.readthedocs.io/en/latest/guide/field-guide/#correct-a-saved-draft) appeared after PR #69 merged. A successful home page response alone can still show an earlier build.

## One-time setup

1. Merge the documentation branch into `main`. Check that [.readthedocs.yaml](https://github.com/snipher-marube/majinexa/blob/main/.readthedocs.yaml), mkdocs.yml and requirements-docs.txt exist at the repository root on the branch being built.
2. Sign in to the [Read the Docs dashboard](https://app.readthedocs.org/dashboard/). If MajiNexa already exists, open it and check the connected repository and default branch. Avoid creating a duplicate project.
3. Otherwise choose **Add project** and select **snipher-marube/majinexa**. If it is missing, check the GitHub integration’s access to this repository. Use the [official import guide](https://docs.readthedocs.com/platform/stable/intro/add-project.html) for a manual connection.
4. Confirm the project name, the available slug and `main` as the default branch. Use the existing repository configuration when prompted. Leave the configuration path at its root default.
5. Open the first build log. Confirm the expected commit, Python installation, documentation dependencies and successful MkDocs build. Open the published version using the dashboard link.

For a fork, replace the project URL, badge and repository links with your own before sharing.

## What runs on each build

| File | Responsibility |
| --- | --- |
| .readthedocs.yaml | Selects the version 2 build environment, Python 3.14, MkDocs and strict warnings |
| requirements-docs.txt | Pins the builder, Material theme and Markdown extensions separately from the application |
| mkdocs.yml | Defines navigation, source repository, search, diagrams and the canonical URL supplied by the host |
| docs/ | Contains public pages, screenshots and [synthetic downloads](../guide/examples.md) |
| docs/assets/ | Supplies the water-drop logo and favicon, contour illustration and handbook stylesheet |

A connected GitHub integration can trigger builds on pushes. For manual imports configure the webhook as described in the import guide. After a merge, compare the build commit with the latest commit on main. GitHub’s preview artifact and Read the Docs publication are separate checks.

## Reproduce locally

From the repository root with uv and Python 3.14 available, run

```sh
uv run --no-project --isolated --python 3.14 --with-requirements requirements-docs.txt mkdocs build --strict
python3 scripts/check_handbook.py
```

The normal development shortcut is `make docs-check`. It builds with strict warnings, resolves links and fragments under a version prefix, checks local images, scripts and stylesheets, and compares the published logo with the application icon. It does not contact external websites.

For live editing on a configured development checkout, run `make docs` and open [the local handbook](http://127.0.0.1:8001). Keep the three tool versions aligned with uv.lock when updating dependencies.

## Review a pull request

Open the Read the Docs check on the pull request and follow the preview link for that revision. Check the displayed version before sharing feedback. Use relative links between handbook pages so a reader stays in the preview. A successful preview leaves the main handbook unchanged. After merge, verify the commit in the main build log and check the latest site.

The header and favicon share `docs/assets/majinexa.svg`. Keep that file identical to `frontend/public/majinexa.svg`. The site uses system fonts. Colors and responsive layouts live in `docs/assets/handbook.css`. Add new Markdown pages to the appropriate section of `mkdocs.yml`.

## Check the published site

- Open the English and Kiswahili field guides from the home page. Follow a link to the API and download the synthetic boundary example.
- Search for “work orders” and check that the architecture diagram renders. Verify that links stay inside the intended version.
- Review all published pages, including the development journal, for information that should stay private. Do not add credentials, local configuration files, real field records or identifying screenshots to docs.

## Resolve common failures

| Symptom | Action |
| --- | --- |
| Configuration missing | Check the exact filename, case, branch and commit in the build log. Earlier tags may lack this configuration. |
| Theme or extension missing | Verify the requirements installation step and reproduce with the isolated command above. |
| Strict build fails | Fix the first warning, including missing links, invalid navigation or anchors. Rebuild before merging. |
| Build succeeds but the site returns 404 | Use the dashboard’s actual project address and check the selected version and visibility. |
| No new build after a push | Check integration permissions and webhook delivery, then trigger a manual build of the intended version. |

See the [MkDocs integration guide](https://docs.readthedocs.com/platform/stable/intro/mkdocs.html) and [configuration reference](https://docs.readthedocs.com/platform/stable/config-file/v2.html).
