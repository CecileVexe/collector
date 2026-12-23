#!/usr/bin/env bash
set -euo pipefail

cluster="${1:-collector}"
echo "Volumes EBS créés par le pilote CSI du cluster $cluster"
region="${AWS_REGION:-us-east-1}"
filter="Name=tag:ebs.csi.aws.com/cluster,Values=true"

for _ in $(seq 1 30); do
  in_use="$(aws ec2 describe-volumes --region "$region" --filters "$filter" "Name=status,Values=in-use" \
    --query 'length(Volumes)' --output text)"
  [ "$in_use" = "0" ] && break
  echo "Volumes encore attachés : $in_use"
  sleep 10
done

volumes="$(aws ec2 describe-volumes --region "$region" --filters "$filter" "Name=status,Values=available" \
  --query 'Volumes[].VolumeId' --output text)"
if [ -z "$volumes" ]; then
  echo "Aucun volume EBS orphelin"
  exit 0
fi
for volume in $volumes; do
  echo "Suppression du volume orphelin $volume"
  aws ec2 delete-volume --region "$region" --volume-id "$volume"
done
