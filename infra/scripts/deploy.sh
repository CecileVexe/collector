#!/usr/bin/env bash
set -euo pipefail

project="$1"
environment="$2"
image="$3"
seed="${4:-false}"

root="$(cd "$(dirname "$0")/.." && pwd)"
templates="$root/k8s/apps"
CERT_ISSUER="${CERT_ISSUER:-letsencrypt-prod}"
SOURCE_HASH="${SOURCE_HASH:-inconnu}"
DOMAIN="$(kubectl get configmap collector-platform -n default -o jsonpath='{.data.domain}')"

case "$environment" in
  production) suffix="" ; realm="collector" ;;
  staging) suffix="-staging" ; realm="collector-staging" ;;
  *) echo "Environnement inconnu : $environment" >&2 ; exit 1 ;;
esac

diagnose() {
  echo "::group::Diagnostic : pods et événements de $environment"
  kubectl get nodes -o wide || true
  kubectl get pods --namespace "$environment" -o wide || true
  kubectl get events --namespace "$environment" --sort-by=.lastTimestamp | tail -20 || true
  echo "::endgroup::"
}

ready_nodes="$(kubectl get nodes --no-headers 2>/dev/null | awk '$2 == "Ready"' | wc -l)"
if [ "$ready_nodes" -eq 0 ]; then
  echo "Aucun nœud prêt dans le cluster : relancer le workflow Infrastructure (destroy puis apply) avant de déployer" >&2
  exit 1
fi
echo "Nœuds prêts : $ready_nodes"

render() {
  python3 "$root/scripts/render.py" "$@"
}

secret_value() {
  kubectl get secret "$1" --namespace "$environment" -o jsonpath="{.data.$2}" | base64 -d
}

run_job() {
  local task="$1"
  echo "::group::Job $task de $project"
  kubectl delete job "$project-$task" --namespace "$environment" --ignore-not-found --wait=true
  render "$templates/job.yaml" NAME="$project" TASK="$task" IMAGE="$image" \
    | kubectl apply --namespace "$environment" -f -
  local succeeded="" failed=""
  for _ in $(seq 1 60); do
    succeeded="$(kubectl get job "$project-$task" --namespace "$environment" -o jsonpath='{.status.succeeded}')"
    failed="$(kubectl get job "$project-$task" --namespace "$environment" \
      -o jsonpath='{.status.conditions[?(@.type=="Failed")].status}')"
    if [ "$succeeded" = "1" ] || [ "$failed" = "True" ]; then
      break
    fi
    sleep 5
  done
  if [ "$succeeded" = "1" ] || [ "$failed" = "True" ]; then
    kubectl logs "job/$project-$task" --namespace "$environment" --tail=50 || true
  fi
  echo "::endgroup::"
  if [ "$succeeded" != "1" ]; then
    diagnose
    echo "Le job $task de $project a échoué : la version en place n'est pas modifiée" >&2
    exit 1
  fi
}

wait_rollout() {
  if ! kubectl rollout status "deployment/$project" --namespace "$environment" --timeout=300s; then
    diagnose
    echo "Déploiement en échec : retour à la version précédente" >&2
    kubectl rollout undo "deployment/$project" --namespace "$environment" || true
    kubectl rollout status "deployment/$project" --namespace "$environment" --timeout=300s || true
    exit 1
  fi
}

smoke_test() {
  local url="$1"
  kubectl wait --for=condition=Ready "certificate/$project-tls" --namespace "$environment" --timeout=600s
  for attempt in $(seq 1 12); do
    if curl -fsS --max-time 10 -o /dev/null "$url"; then
      echo "Test de fumée réussi : $url"
      return 0
    fi
    echo "Essai $attempt : $url ne répond pas encore"
    sleep 10
  done
  echo "Test de fumée en échec : $url" >&2
  exit 1
}

kubectl apply --namespace "$environment" -f "$templates/networkpolicies.yaml"

case "$project" in
  catalogue-service|fraud-service|notification-service)
    short="${project%-service}"
    db_password="$(secret_value postgres-credentials "${short^^}_DB_PASSWORD")"
    mq_user="$(secret_value "$environment-$short-user-credentials" username)"
    mq_password="$(secret_value "$environment-$short-user-credentials" password)"
    urls="$(python3 - "$short" "$db_password" "$mq_user" "$mq_password" "$environment" <<'PY'
import sys
from urllib.parse import quote
short, db_password, mq_user, mq_password, vhost = sys.argv[1:]
print(f"postgres://{short}:{quote(db_password, safe='')}@postgres:5432/{short}")
print(f"amqp://{quote(mq_user, safe='')}:{quote(mq_password, safe='')}@collector-rabbit.messaging.svc.cluster.local:5672/{quote(vhost, safe='')}")
PY
)"
    kubectl create secret generic "$project-runtime" --namespace "$environment" \
      --from-literal=DATABASE_URL="$(sed -n 1p <<< "$urls")" \
      --from-literal=RABBITMQ_URL="$(sed -n 2p <<< "$urls")" \
      --dry-run=client -o yaml | kubectl apply -f -

    run_job migrate
    if [ "$seed" = "true" ] && [ "$short" != "fraud" ]; then
      run_job seed
    fi

    replicas=1
    if [ "$environment" = "production" ]; then
      replicas=2
      if [ "$short" = "catalogue" ]; then
        replicas=3
      fi
    fi
    host="api-$short$suffix.$DOMAIN"
    echo "::group::Déploiement de $project ($image) sur https://$host"
    render "$templates/service.yaml" NAME="$project" IMAGE="$image" REPLICAS="$replicas" HOST="$host" \
      SOURCE_HASH="$SOURCE_HASH" \
      CERT_ISSUER="$CERT_ISSUER" \
      CORS_ORIGINS="https://app$suffix.$DOMAIN,https://admin$suffix.$DOMAIN" \
      OIDC_ISSUER="https://auth.$DOMAIN/realms/$realm" \
      OIDC_JWKS_URI="http://collector-kc-service.keycloak.svc.cluster.local:8080/realms/$realm/protocol/openid-connect/certs" \
      | kubectl apply --namespace "$environment" -f -
    if [ "$environment" = "production" ] && [ "$short" = "catalogue" ]; then
      render "$templates/hpa.yaml" NAME="$project" MIN_REPLICAS=3 MAX_REPLICAS=6 \
        | kubectl apply --namespace "$environment" -f -
    fi
    wait_rollout
    echo "::endgroup::"
    smoke_test "https://$host/health/ready"
    ;;
  front-office|back-office)
    if [ "$project" = "front-office" ]; then
      host="app$suffix.$DOMAIN"
      config="$(jq -cn --arg authority "https://auth.$DOMAIN/realms/$realm" \
        --arg catalogue "https://api-catalogue$suffix.$DOMAIN" \
        --arg notification "https://api-notification$suffix.$DOMAIN" \
        '{oidcAuthority: $authority, oidcClientId: "collector-front", catalogueUrl: $catalogue, notificationUrl: $notification}')"
    else
      host="admin$suffix.$DOMAIN"
      config="$(jq -cn --arg authority "https://auth.$DOMAIN/realms/$realm" \
        --arg catalogue "https://api-catalogue$suffix.$DOMAIN" \
        --arg fraud "https://api-fraud$suffix.$DOMAIN" \
        '{oidcAuthority: $authority, oidcClientId: "collector-back-office", catalogueUrl: $catalogue, fraudUrl: $fraud}')"
    fi
    replicas=1
    if [ "$environment" = "production" ]; then
      replicas=2
    fi
    echo "::group::Déploiement de $project ($image) sur https://$host"
    echo "config.json : $config"
    render "$templates/front.yaml" NAME="$project" IMAGE="$image" REPLICAS="$replicas" HOST="$host" \
      SOURCE_HASH="$SOURCE_HASH" \
      CERT_ISSUER="$CERT_ISSUER" CONFIG_JSON="$config" \
      CONFIG_CHECKSUM="$(sha256sum <<< "$config" | cut -c1-16)" \
      | kubectl apply --namespace "$environment" -f -
    wait_rollout
    echo "::endgroup::"
    smoke_test "https://$host/config.json"
    ;;
  *)
    echo "Projet inconnu : $project" >&2
    exit 1
    ;;
esac

if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  echo "- \`$project\` → $environment : https://$host (\`$image\`)" >> "$GITHUB_STEP_SUMMARY"
fi
