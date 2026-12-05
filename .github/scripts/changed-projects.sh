#!/usr/bin/env bash
set -euo pipefail

base="${1:-}"

all_projects() {
  for manifest in packages/*/package.json services/*/package.json apps/*/package.json; do
    [ -f "$manifest" ] || continue
    dir="$(dirname "$manifest")"
    jq -c --arg path "$dir" --arg slug "$(basename "$dir")" '{name: .name, path: $path, slug: $slug}' "$manifest"
  done
}

emit() {
  echo "projects=$(jq -cs '.' )"
}

if [ -z "$base" ] || [ "$base" = "0000000000000000000000000000000000000000" ] || ! git cat-file -e "$base^{commit}" 2>/dev/null; then
  all_projects | emit
  exit 0
fi

changed="$(git diff --name-only "$base"...HEAD)"

if echo "$changed" | grep -qE '^(package\.json|package-lock\.json|\.nvmrc|\.npmrc|packages/|\.github/)'; then
  all_projects | emit
  exit 0
fi

all_projects | while read -r project; do
  path="$(echo "$project" | jq -r '.path')"
  if echo "$changed" | grep -q "^$path/"; then
    echo "$project"
  fi
done | emit
