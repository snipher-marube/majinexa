#!/usr/bin/env bash
set -euo pipefail

if [[ $# -eq 2 && $1 == --candidate && $2 =~ ^sha256:[a-f0-9]{64}$ ]]; then
  image=$2
elif [[ $# -eq 0 || ( $# -eq 1 && $1 == --release ) ]]; then
  image=$(docker compose config --images db)
  [[ "$image" =~ @sha256:[0-9a-f]{64}$ ]] || { echo "Expected a pinned database image" >&2; exit 1; }
else
  echo "Usage: review-image.sh [--release | --candidate sha256:IMAGE_ID]" >&2
  exit 2
fi
report=$(mktemp)
trap 'rm -f "$report"' EXIT
trivy image --image-src docker --scanners vuln --format json --output "$report" "$image"
jq -e 'any(.Results[]; .Class == "os-pkgs" and (.Packages | length) > 0)' "$report" >/dev/null
echo "### Database image review"
jq -r '.Metadata.OS | "Base OS — \(.Family) \(.Name), end of support flagged — \(.EOSL // false)"' "$report"
echo
echo "\`$image\`"
echo
jq -r '
  [.Results[].Vulnerabilities[]?] as $all |
  ($all | group_by(.Severity)[] |
    "- " + .[0].Severity + " — " + (length|tostring) +
    " findings, " + (map(select(.FixedVersion != null and .FixedVersion != ""))|length|tostring) + " with a listed fix"),
  if ($all|length) == 0 then "No matching advisories found." else empty end
' "$report"
jq -e '.Metadata.OS.Family != null and .Metadata.OS.EOSL != true' "$report" >/dev/null || {
  echo "Unknown or unsupported database base OS. Review the image before use." >&2
  exit 1
}

if [[ $# -gt 0 ]]; then
  jq -e 'all(.Results[].Vulnerabilities[]?; .Severity != "HIGH" and .Severity != "CRITICAL")' "$report" >/dev/null || {
    echo "Release blocked by high or critical database image findings." >&2
    exit 1
  }
fi
