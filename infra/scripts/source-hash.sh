#!/usr/bin/env bash
set -euo pipefail

project_path="$1"

package_dir() {
  for manifest in packages/*/package.json; do
    if [ "$(jq -r .name "$manifest")" = "$1" ]; then
      dirname "$manifest"
      return
    fi
  done
}

declare -A seen=()
queue=("$project_path")
paths=()
while [ "${#queue[@]}" -gt 0 ]; do
  current="${queue[0]}"
  queue=("${queue[@]:1}")
  [ -n "${seen[$current]:-}" ] && continue
  seen[$current]=1
  paths+=("$current")
  for dependency in $(jq -r '(.dependencies // {}) | keys[] | select(startswith("@collector/"))' "$current/package.json"); do
    queue+=("$(package_dir "$dependency")")
  done
done

{
  for path in $(printf '%s\n' "${paths[@]}" package.json package-lock.json .dockerignore | sort); do
    echo "$path $(git rev-parse "HEAD:$path")"
  done
} | sha256sum | cut -c1-16
