#!/usr/bin/env bash
set -euo pipefail

cluster="${1:-collector}"
region="${AWS_REGION:-us-east-1}"

if ! aws eks describe-cluster --name "$cluster" --region "$region" >/dev/null 2>&1; then
  echo "Cluster $cluster absent : rien à nettoyer"
  exit 0
fi

aws eks update-kubeconfig --name "$cluster" --region "$region"

ready_nodes="$(kubectl get nodes --no-headers 2>/dev/null | awk '$2 == "Ready"' | wc -l)"

for ns in $(kubectl get namespaces -o jsonpath='{.items[*].metadata.name}'); do
  case "$ns" in
    default|kube-system|kube-public|kube-node-lease) ;;
    *) kubectl delete namespace "$ns" --wait=false ;;
  esac
done

kubectl delete pvc --all --namespace default --wait=false
kubectl get svc --all-namespaces -o json \
  | jq -r '.items[] | select(.spec.type == "LoadBalancer") | "\(.metadata.namespace) \(.metadata.name)"' \
  | while read -r ns name; do kubectl delete svc "$name" --namespace "$ns" --wait=false; done

if [ "$ready_nodes" -eq 0 ]; then
  echo "Aucun nœud prêt : le pilote EBS ne peut pas supprimer les volumes, ils seront supprimés après Terraform"
  exit 0
fi

for _ in $(seq 1 60); do
  volumes="$(kubectl get pv --no-headers 2>/dev/null | wc -l)"
  balancers="$(kubectl get svc --all-namespaces -o json | jq '[.items[] | select(.spec.type == "LoadBalancer")] | length')"
  echo "Volumes restants : $volumes, load balancers restants : $balancers"
  if [ "$volumes" -eq 0 ] && [ "$balancers" -eq 0 ]; then
    exit 0
  fi
  sleep 10
done

echo "Nettoyage incomplet après 10 minutes : vérifier les volumes EBS et les load balancers dans la console" >&2
exit 1
