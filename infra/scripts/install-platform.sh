#!/usr/bin/env bash
set -euo pipefail

here="$(cd "$(dirname "$0")/../k8s/platform" && pwd)"

TRAEFIK_CHART_VERSION="43.3.1"
CERT_MANAGER_CHART_VERSION="v1.22.0"
METRICS_SERVER_CHART_VERSION="3.14.0"

echo "::group::StorageClass gp3 et namespaces"
kubectl apply -f "$here/storageclass-gp3.yaml"
kubectl apply -f "$here/namespaces.yaml"
kubectl get storageclass
echo "::endgroup::"

echo "::group::Dépôts Helm"
helm repo add jetstack https://charts.jetstack.io --force-update
helm repo add traefik https://traefik.github.io/charts --force-update
helm repo add metrics-server https://kubernetes-sigs.github.io/metrics-server --force-update
helm repo update
echo "::endgroup::"

echo "::group::cert-manager (chart $CERT_MANAGER_CHART_VERSION)"
helm upgrade --install cert-manager jetstack/cert-manager \
  --version "$CERT_MANAGER_CHART_VERSION" --namespace cert-manager --create-namespace \
  -f "$here/cert-manager-values.yaml" --wait --timeout 10m
kubectl rollout status deployment/cert-manager-webhook -n cert-manager --timeout=300s
echo "::endgroup::"

echo "::group::Traefik (chart $TRAEFIK_CHART_VERSION) derrière un NLB"
helm upgrade --install traefik traefik/traefik \
  --version "$TRAEFIK_CHART_VERSION" --namespace traefik --create-namespace \
  -f "$here/traefik-values.yaml" --wait --timeout 10m
echo "::endgroup::"

echo "::group::Adresse du load balancer et domaine sslip.io"
lb_hostname=""
for _ in $(seq 1 60); do
  lb_hostname="$(kubectl get svc traefik -n traefik -o jsonpath='{.status.loadBalancer.ingress[0].hostname}')"
  [ -n "$lb_hostname" ] && break
  sleep 5
done
if [ -z "$lb_hostname" ]; then
  echo "Le load balancer n'a pas de nom après 5 minutes" >&2
  exit 1
fi
echo "Load balancer : $lb_hostname"

lb_ip=""
for attempt in $(seq 1 60); do
  for ip in $(getent ahostsv4 "$lb_hostname" | awk '{print $1}' | sort -u); do
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "http://$ip/" || true)"
    echo "Essai $attempt : $ip -> $code"
    if [ "$code" = "404" ]; then
      lb_ip="$ip"
      break 2
    fi
  done
  sleep 10
done
if [ -z "$lb_ip" ]; then
  echo "Aucune adresse du load balancer ne répond après 10 minutes" >&2
  exit 1
fi
domain="$lb_ip.sslip.io"
echo "Domaine : $domain"

kubectl create configmap collector-platform --namespace default \
  --from-literal=loadBalancer="$lb_hostname" --from-literal=domain="$domain" \
  --dry-run=client -o yaml | kubectl apply -f -
echo "::endgroup::"

echo "::group::Émetteurs Let's Encrypt (staging et production)"
kubectl apply -f "$here/cluster-issuers.yaml"
kubectl wait --for=condition=Ready clusterissuer/letsencrypt-staging clusterissuer/letsencrypt-prod --timeout=180s
kubectl get clusterissuer
echo "::endgroup::"

echo "::group::metrics-server (chart $METRICS_SERVER_CHART_VERSION)"
helm upgrade --install metrics-server metrics-server/metrics-server \
  --version "$METRICS_SERVER_CHART_VERSION" --namespace kube-system \
  -f "$here/metrics-server-values.yaml" --wait --timeout 10m
kubectl wait --for=condition=Available apiservice/v1beta1.metrics.k8s.io --timeout=180s
echo "::endgroup::"

echo "::group::Vérification du point d'entrée"
code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "http://app.$domain/" || true)"
echo "http://app.$domain/ -> $code (404 attendu : Traefik répond, aucune route)"
if [ "$code" != "404" ]; then
  echo "Traefik ne répond pas sur le domaine" >&2
  exit 1
fi
for _ in $(seq 1 12); do
  kubectl top nodes && break
  sleep 10
done
echo "::endgroup::"

if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  {
    echo "### Plateforme installée"
    echo "- Load balancer : \`$lb_hostname\`"
    echo "- Domaine : \`$domain\` (app.$domain, admin.$domain, auth.$domain)"
  } >> "$GITHUB_STEP_SUMMARY"
fi
