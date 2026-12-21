#!/usr/bin/env bash
set -euo pipefail
version=$(cat PREVIEW_VERSION)
[[ $version =~ ^v0\.1\.0-alpha\.[1-9][0-9]*$ ]] || { echo "Invalid alpha version" >&2; exit 1; }
commit=$(git rev-parse HEAD)
prefix=majinexa-$version
for file in frontend/dist/index.html site/index.html sbom.cdx.json "${1:?Supply the generated OpenAPI path}" CHANGELOG.md; do
  test -s "$file"
done
mkdir preview-release
git archive --prefix="$prefix/" --format=tar.gz -o "preview-release/$prefix-source.tar.gz" "$commit"
tar -czf "preview-release/$prefix-web.tar.gz" -C frontend/dist .
tar -czf "preview-release/$prefix-handbook.tar.gz" -C site .
cp sbom.cdx.json preview-release/
cp "$1" preview-release/openapi.yml
cp CHANGELOG.md preview-release/
cd preview-release
printf 'MajiNexa %s\n\nDevelopment preview for synthetic data only. Production remains on hold.\n\nCommit %s\n\nSee CHANGELOG.md for changes and verify downloads with sha256sum -c SHA256SUMS.\n' "$version" "$commit" > NOTES.md
sha256sum -- * > SHA256SUMS
sha256sum -c SHA256SUMS
