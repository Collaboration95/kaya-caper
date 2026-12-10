#!/usr/bin/env bash
# Build, push and deploy Kaya Caper to the Lightsail container service `kaya-caper`.
# Usage: AWS_PROFILE=<profile> deploy/lightsail.sh
set -euo pipefail
cd "$(dirname "$0")/.."
SERVICE=kaya-caper
npm run build
docker build --platform linux/amd64 -f deploy/Dockerfile -t "$SERVICE:latest" .
IMAGE=$(aws lightsail push-container-image --service-name "$SERVICE" --label web --image "$SERVICE:latest" \
  | grep -o ':'"$SERVICE"'\.web\.[0-9]*' | tail -1)
aws lightsail create-container-service-deployment --service-name "$SERVICE" \
  --containers "{\"web\":{\"image\":\"$IMAGE\",\"ports\":{\"80\":\"HTTP\"}}}" \
  --public-endpoint '{"containerName":"web","containerPort":80,"healthCheck":{"path":"/healthz","successCodes":"200"}}' \
  --query 'containerService.url' --output text
