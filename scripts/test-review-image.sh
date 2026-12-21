#!/usr/bin/env bash
set -euo pipefail

# Exercise the policy without pulling images or using a scanner database.
docker() { printf 'example/db@sha256:%064d\n' 0; }
trivy() {
  while [[ $1 != --output ]]; do shift; done
  jq -n --arg severity "$severity" --argjson eosl "$eosl" '{
    Metadata: {OS: {Family:"test", EOSL:$eosl}},
    Results: [{Class:"os-pkgs", Packages:[{}], Vulnerabilities:[{Severity:$severity}]}]
  }' > "$2"
}
export -f docker trivy
export severity=MEDIUM eosl=false
review() { bash scripts/review-image.sh "$@" >/dev/null; }
review --release
review --candidate "$(printf "sha256:%064d" 1)"
if review --candidate mutable-tag 2>/dev/null; then exit 1; fi
for severity in HIGH CRITICAL; do
  review
  if review --release 2>/dev/null; then exit 1; fi
  if review --candidate "$(printf "sha256:%064d" 1)" 2>/dev/null; then exit 1; fi
done
severity=LOW
eosl=true
if review 2>/dev/null; then exit 1; fi
