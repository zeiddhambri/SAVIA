#!/usr/bin/env bash
set -euo pipefail

: "${PROJECT_ID:?Set PROJECT_ID}"
: "${REGION:?Set REGION}"
: "${ARTIFACT_IMAGE:?Set ARTIFACT_IMAGE, e.g. REGION-docker.pkg.dev/PROJECT/REPOSITORY/savia-worker:VERSION}"
: "${WORKER_RUNTIME_SA:?Set WORKER_RUNTIME_SA}"
: "${SQL_HOST:?Set SQL_HOST}"
: "${SQL_WORKER_USER:?Set SQL_WORKER_USER (least-privilege DB role)}"
: "${SQL_DB_NAME:?Set SQL_DB_NAME}"
: "${SQL_WORKER_PASSWORD_SECRET:?Set SQL_WORKER_PASSWORD_SECRET (Secret Manager secret name)}"
: "${GEMINI_API_KEY_SECRET:?Set GEMINI_API_KEY_SECRET (Secret Manager secret name)}"

SERVICE="${SERVICE:-savia-agent-worker}"
DRY_RUN="${DRY_RUN:-1}"

build_cmd=(gcloud builds submit --project "$PROJECT_ID" --config infra/gcp/cloudbuild-worker.yaml --substitutions "_IMAGE=$ARTIFACT_IMAGE" .)
deploy_cmd=(
  gcloud run deploy "$SERVICE"
  --project "$PROJECT_ID"
  --region "$REGION"
  --image "$ARTIFACT_IMAGE"
  --service-account "$WORKER_RUNTIME_SA"
  --no-allow-unauthenticated
  --min 1
  --max 2
  --concurrency 1
  --cpu 1
  --memory 1Gi
  --timeout 900
  --set-env-vars "SQL_HOST=$SQL_HOST,SQL_USER=$SQL_WORKER_USER,SQL_DB_NAME=$SQL_DB_NAME,SAVIA_AGENT_MODEL=gemini-4-hydrogen,WORKER_BATCH_SIZE=3"
  --set-secrets "SQL_PASSWORD=$SQL_WORKER_PASSWORD_SECRET:latest,GEMINI_API_KEY=$GEMINI_API_KEY_SECRET:latest"
)

if [[ -n "${VPC_CONNECTOR:-}" ]]; then
  deploy_cmd+=(--vpc-connector "$VPC_CONNECTOR" --vpc-egress private-ranges-only)
fi

print_command() {
  printf '$'
  printf ' %q' "$@"
  printf '\n'
}

print_command "${build_cmd[@]}"
if [[ "$DRY_RUN" == "0" ]]; then "${build_cmd[@]}"; fi

print_command "${deploy_cmd[@]}"
if [[ "$DRY_RUN" == "0" ]]; then "${deploy_cmd[@]}"; fi

if [[ "$DRY_RUN" == "0" ]]; then
  WORKER_URL="$(gcloud run services describe "$SERVICE" --project "$PROJECT_ID" --region "$REGION" --format='value(status.url)')"
  printf '\nWorker URL: %s\n' "$WORKER_URL"
  printf 'Next: grant roles/run.invoker to the dedicated Scheduler service account, then run setup-worker-scheduler.sh.\n'
else
  printf '\nDRY_RUN=1: no cloud resource was changed.\n'
fi
