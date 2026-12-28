#!/usr/bin/env bash
set -euo pipefail

project="$1"
project_path="$2"
registry="$3"
branch="${GITHUB_REF_NAME:?}"
run_number="${GITHUB_RUN_NUMBER:?}"
output="${GITHUB_OUTPUT:-/dev/null}"
repository="collector/$project"

case "$branch" in
  release/*|hotfix/*) version="${branch#*/}" ;;
  *) echo "La livraison ne part que d'une branche release/x.y.z ou hotfix/x.y.z (branche actuelle : $branch)" >&2 ; exit 1 ;;
esac
if ! [[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Version invalide dans le nom de branche : $version (attendu : MAJEUR.MINEUR.CORRECTIF)" >&2
  exit 1
fi

hash="$(bash "$(dirname "$0")/source-hash.sh" "$project_path")"

existing_tags="$(aws ecr describe-images --repository-name "$repository" --image-ids imageTag="src-$hash" \
  --query 'imageDetails[0].imageTags' --output text 2>/dev/null || true)"
reuse_tag=""
for tag in $existing_tags; do
  case "$tag" in
    src-*) ;;
    *-rc.*) reuse_tag="$tag" ; break ;;
    *) [ -z "$reuse_tag" ] && reuse_tag="$tag" ;;
  esac
done

if [ -n "$reuse_tag" ]; then
  build=false
  image="$registry/$repository:$reuse_tag"
else
  build=true
  image="$registry/$repository:$version-rc.$run_number"
fi

deployed_hash() {
  kubectl get deployment "$project" --namespace "$1" \
    -o jsonpath='{.metadata.annotations.collector\.io/source-hash}' 2>/dev/null || true
}
staging_hash="$(deployed_hash staging)"
production_hash="$(deployed_hash production)"
staging=true
production=true
[ "$staging_hash" = "$hash" ] && staging=false
[ "$production_hash" = "$hash" ] && production=false

{
  echo "version=$version"
  echo "hash=$hash"
  echo "image=$image"
  echo "build=$build"
  echo "staging=$staging"
  echo "production=$production"
} >> "$output"

if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  {
    echo "### Plan de livraison de \`$project\` $version"
    echo "| | Valeur |"
    echo "|---|---|"
    echo "| Empreinte des sources | \`$hash\` |"
    echo "| Image | \`$image\` $([ "$build" = true ] && echo "(à construire)" || echo "(déjà dans ECR, réutilisée)") |"
    echo "| Staging | $([ "$staging" = true ] && echo "à déployer (en place : \`${staging_hash:-aucune}\`)" || echo "déjà à jour") |"
    echo "| Production | $([ "$production" = true ] && echo "à promouvoir après validation (en place : \`${production_hash:-aucune}\`)" || echo "déjà à jour") |"
  } >> "$GITHUB_STEP_SUMMARY"
fi
echo "Version $version, empreinte $hash, image $image, construction $build, staging $staging, production $production"
