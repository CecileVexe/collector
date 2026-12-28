#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"

CLUSTER_OPERATOR_VERSION="v2.23.3"
TOPOLOGY_OPERATOR_VERSION="v1.20.6"

echo "::group::Opérateur RabbitMQ $CLUSTER_OPERATOR_VERSION"
kubectl apply -f "https://github.com/rabbitmq/cluster-operator/releases/download/$CLUSTER_OPERATOR_VERSION/cluster-operator.yml"
kubectl rollout status deployment/rabbitmq-cluster-operator -n rabbitmq-system --timeout=300s
echo "::endgroup::"

echo "::group::Messaging Topology Operator $TOPOLOGY_OPERATOR_VERSION"
kubectl apply -f "https://github.com/rabbitmq/messaging-topology-operator/releases/download/$TOPOLOGY_OPERATOR_VERSION/messaging-topology-operator-with-certmanager.yaml"
kubectl rollout status deployment/messaging-topology-operator -n rabbitmq-system --timeout=300s
echo "::endgroup::"

echo "::group::Cluster RabbitMQ (namespace messaging)"
kubectl apply -f "$root/k8s/rabbitmq/cluster.yaml"
for _ in $(seq 1 60); do
  kubectl get statefulset collector-rabbit-server -n messaging >/dev/null 2>&1 && break
  sleep 5
done
kubectl rollout status statefulset/collector-rabbit-server -n messaging --timeout=600s
kubectl wait --for=condition=AllReplicasReady rabbitmqcluster/collector-rabbit -n messaging --timeout=300s
echo "::endgroup::"

for environment in "$@"; do
  echo "::group::Topologie du vhost $environment"
  sed "s|\${ENVIRONMENT}|$environment|g" "$root/k8s/rabbitmq/topology.yaml" \
    | kubectl apply --namespace "$environment" -f -
  kubectl wait --for=condition=Ready --timeout=300s --namespace "$environment" \
    vhosts.rabbitmq.com --all
  kubectl wait --for=condition=Ready --timeout=300s --namespace "$environment" \
    exchanges.rabbitmq.com,queues.rabbitmq.com,bindings.rabbitmq.com,users.rabbitmq.com,permissions.rabbitmq.com --all
  kubectl get secret --namespace "$environment" -o name | grep user-credentials
  kubectl exec collector-rabbit-server-0 -n messaging -c rabbitmq -- \
    rabbitmqctl list_queues -p "$environment" name type arguments --quiet
  kubectl exec collector-rabbit-server-0 -n messaging -c rabbitmq -- \
    rabbitmqctl list_permissions -p "$environment" --quiet
  echo "::endgroup::"
done
