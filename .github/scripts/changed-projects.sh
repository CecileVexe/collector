#!/usr/bin/env bash
set -euo pipefail

base="${1:-}"

all_projects() {
  for manifest in packages/*/package.json services/*/package.json apps/*/package.json; do
    [ -f "$manifest" ] || continue
    dir="$(dirname "$manifest")"
    dockerfile=false
    [ -f "$dir/Dockerfile" ] && dockerfile=true
    jq -c --arg path "$dir" --arg slug "$(basename "$dir")" --argjson dockerfile "$dockerfile" \
      '{name: .name, path: $path, slug: $slug, dockerfile: $dockerfile,
        lint: ((.scripts // {}) | has("lint")),
        unit: ((.scripts // {}) | has("test:cov")),
        integration: ((.scripts // {}) | has("test:integration")),
        uses: ([(.dependencies // {}) | keys[] | select(startswith("@collector/"))])}' "$manifest"
  done
}

emit() {
  echo "projects=$(jq -cs 'map(del(.uses))')"
}

if [ -z "$base" ] || [ "$base" = "0000000000000000000000000000000000000000" ] || ! git cat-file -e "$base^{commit}" 2>/dev/null; then
  all_projects | emit
  exit 0
fi

changed="$(git diff --name-only "$base"...HEAD)"

if echo "$changed" | grep -qE '^(package\.json|package-lock\.json|\.nvmrc|\.npmrc|\.dockerignore|\.github/)'; then
  all_projects | emit
  exit 0
fi

projects="$(all_projects)"

changed_packages="$(echo "$projects" | while read -r project; do
  path="$(echo "$project" | jq -r '.path')"
  if [[ "$path" == packages/* ]] && echo "$changed" | grep -q "^$path/"; then
    echo "$project" | jq -r '.name'
  fi
done)"

echo "$projects" | while read -r project; do
  path="$(echo "$project" | jq -r '.path')"
  if echo "$changed" | grep -q "^$path/"; then
    echo "$project"
    continue
  fi
  for package in $changed_packages; do
    if echo "$project" | jq -e --arg package "$package" '.uses | index($package)' > /dev/null; then
      echo "$project"
      break
    fi
  done
done | emit
