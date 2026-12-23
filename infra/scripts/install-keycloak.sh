#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"

KEYCLOAK_VERSION="26.8.4"
CERT_ISSUER="${CERT_ISSUER:-letsencrypt-prod}"
DOMAIN="$(kubectl get configmap collector-platform -n default -o jsonpath='{.data.domain}')"

bash "$root/scripts/install-postgres.sh" --namespace-access keycloak keycloak

echo "::group::Secrets de Keycloak"
db_password="$(kubectl get secret postgres-credentials -n keycloak -o jsonpath='{.data.KEYCLOAK_DB_PASSWORD}' | base64 -d)"
kubectl create secret generic keycloak-db --namespace keycloak \
  --from-literal=username=keycloak --from-literal=password="$db_password" \
  --dry-run=client -o yaml | kubectl apply -f -
if kubectl get secret collector-test-users -n keycloak >/dev/null 2>&1; then
  echo "Secret collector-test-users déjà présent : mots de passe conservés"
else
  kubectl create secret generic collector-test-users --namespace keycloak \
    --from-literal=ALICE_PASSWORD="$(openssl rand -hex 12)" \
    --from-literal=BOB_PASSWORD="$(openssl rand -hex 12)" \
    --from-literal=ADMIN_PASSWORD="$(openssl rand -hex 12)"
  echo "Secret collector-test-users créé"
fi
echo "::endgroup::"

echo "::group::Opérateur Keycloak $KEYCLOAK_VERSION"
kubectl apply -k "github.com/keycloak/keycloak-k8s-resources/kubernetes?ref=$KEYCLOAK_VERSION"
kubectl rollout status deployment/keycloak-operator -n keycloak --timeout=300s
echo "::endgroup::"

echo "::group::Keycloak sur https://auth.$DOMAIN"
sed -e "s|\${DOMAIN}|$DOMAIN|g" -e "s|\${CERT_ISSUER}|$CERT_ISSUER|g" "$root/k8s/keycloak/keycloak.yaml" \
  | kubectl apply -f -
kubectl wait --for=condition=Ready keycloak/collector-kc -n keycloak --timeout=900s
kubectl wait --for=condition=Ready certificate/keycloak-tls -n keycloak --timeout=600s
echo "::endgroup::"

import_realm() {
  local name="$1" realm="$2" suffix="$3"
  shift 3
  echo "::group::Royaume $realm"
  python3 "$root/scripts/render-realm.py" --source "$root/local/keycloak/collector-realm.json" \
    --name "$name" --realm "$realm" \
    --front-url "https://app$suffix.$DOMAIN" --back-office-url "https://admin$suffix.$DOMAIN" \
    "$@" | kubectl apply -f -
  kubectl wait --for=condition=Done "keycloakrealmimport/$name" -n keycloak --timeout=600s
  errors="$(kubectl get "keycloakrealmimport/$name" -n keycloak \
    -o jsonpath='{.status.conditions[?(@.type=="HasErrors")].status}')"
  if [ "$errors" = "True" ]; then
    kubectl get "keycloakrealmimport/$name" -n keycloak -o yaml >&2
    exit 1
  fi
  issuer="$(curl -fsS --max-time 15 "https://auth.$DOMAIN/realms/$realm/.well-known/openid-configuration" | jq -r .issuer)"
  echo "Émetteur publié : $issuer"
  if [ "$issuer" != "https://auth.$DOMAIN/realms/$realm" ]; then
    echo "Émetteur inattendu" >&2
    exit 1
  fi
  echo "::endgroup::"
}

import_realm realm-production collector ""
import_realm realm-staging collector-staging "-staging" --fresh-ids

if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  {
    echo "### Keycloak"
    echo "- Console : https://auth.$DOMAIN/admin (compte dans le Secret \`collector-kc-initial-admin\`)"
    echo "- Royaumes : \`collector\` (production), \`collector-staging\`"
  } >> "$GITHUB_STEP_SUMMARY"
fi
