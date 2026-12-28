#!/bin/sh
set -eu

API="http://rabbitmq:15672/api"
VHOST="collector"

request() {
  curl -fsS -u "$RABBITMQ_ADMIN_USER:$RABBITMQ_ADMIN_PASSWORD" \
    -H "content-type: application/json" "$@"
}

create_user() {
  request -X PUT "$API/users/$1" --data "{\"password\":\"$2\",\"tags\":\"\"}"
}

set_permissions() {
  request -X PUT "$API/permissions/$VHOST/$1" \
    --data "{\"configure\":\"$2\",\"write\":\"$3\",\"read\":\"$4\"}"
}

request -X PUT "$API/vhosts/$VHOST"
set_permissions "$RABBITMQ_ADMIN_USER" '.*' '.*' '.*'
request -X POST "$API/definitions/$VHOST" --data @/topology/definitions.json

create_user catalogue "$CATALOGUE_MQ_PASSWORD"
set_permissions catalogue '^$' '^catalogue\\.events$' '^$'

create_user notification "$NOTIFICATION_MQ_PASSWORD"
set_permissions notification '^$' '^$' '^notification\\.price-changed$'

create_user fraud "$FRAUD_MQ_PASSWORD"
set_permissions fraud '^$' '^$' '^fraud\\.catalogue-events$'

echo "Topologie RabbitMQ appliquée sur le vhost $VHOST"
