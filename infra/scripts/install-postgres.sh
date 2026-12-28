#!/usr/bin/env bash
set -euo pipefail

access="label"
if [ "${1:-}" = "--namespace-access" ]; then
  access="namespace"
  shift
fi
namespace="$1"
shift
databases=("$@")

root="$(cd "$(dirname "$0")/.." && pwd)"

echo "::group::PostgreSQL dans $namespace (bases : ${databases[*]})"
kubectl create configmap postgres-init --namespace "$namespace" \
  --from-file=init-databases.sh="$root/local/postgres/init-databases.sh" \
  --dry-run=client -o yaml | kubectl apply -f -

if kubectl get secret postgres-credentials --namespace "$namespace" >/dev/null 2>&1; then
  echo "Secret postgres-credentials déjà présent : mots de passe conservés"
else
  args=(--from-literal=POSTGRES_PASSWORD="$(openssl rand -hex 24)")
  for name in "${databases[@]}"; do
    args+=(--from-literal="${name^^}_DB_PASSWORD=$(openssl rand -hex 24)")
  done
  kubectl create secret generic postgres-credentials --namespace "$namespace" "${args[@]}"
  echo "Secret postgres-credentials créé"
fi

kubectl apply --namespace "$namespace" -f "$root/k8s/postgres/service.yaml" \
  -f "$root/k8s/postgres/statefulset.yaml" -f "$root/k8s/postgres/networkpolicy.yaml"
if [ "$access" = "namespace" ]; then
  kubectl apply --namespace "$namespace" -f "$root/k8s/postgres/networkpolicy-namespace.yaml"
fi
kubectl rollout status statefulset/postgres --namespace "$namespace" --timeout=300s
kubectl get pvc --namespace "$namespace"
echo "::endgroup::"

echo "::group::Vérification des bases dans $namespace"
kubectl exec statefulset/postgres --namespace "$namespace" -- \
  psql -U postgres -At -c "SELECT datname FROM pg_database WHERE NOT datistemplate AND datname <> 'postgres' ORDER BY 1"
echo "::endgroup::"

echo "::group::Vérification de la règle réseau dans $namespace"
probe() {
  kubectl run "pg-probe-$RANDOM" --namespace "$1" --rm -i --restart=Never --quiet \
    --image=postgres:17.12-alpine --labels="collector.io/database-access=$2" \
    --command -- pg_isready -h "postgres.$namespace.svc.cluster.local" -t 5 >/dev/null 2>&1
}
if [ "$access" = "namespace" ]; then
  allowed=("$namespace" false)
  denied=(default true)
else
  allowed=("$namespace" true)
  denied=("$namespace" false)
fi
if probe "${allowed[@]}"; then
  echo "Pod autorisé (namespace ${allowed[0]}, label ${allowed[1]}) : connexion acceptée"
else
  echo "Un pod autorisé n'arrive pas à joindre PostgreSQL" >&2
  exit 1
fi
if probe "${denied[@]}"; then
  echo "Un pod non autorisé a pu joindre PostgreSQL : la règle réseau n'est pas appliquée" >&2
  exit 1
else
  echo "Pod non autorisé (namespace ${denied[0]}, label ${denied[1]}) : connexion bloquée par la NetworkPolicy"
fi
echo "::endgroup::"
