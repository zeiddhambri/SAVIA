#!/usr/bin/env bash
set -euo pipefail

: "${PROJECT_ID:?Set PROJECT_ID}"
: "${REGION:?Set REGION}"
: "${WORKER_URL:?Set WORKER_URL from the deployed Cloud Run service}"
: "${SCHEDULER_SERVICE_ACCOUNT:?Set SCHEDULER_SERVICE_ACCOUNT}"

JOB_NAME="${JOB_NAME:-savia-agent-worker-minute}"
SERVICE="${SERVICE:-savia-agent-worker}"
DRY_RUN="${DRY_RUN:-1}"
URI="${WORKER_URL%/}/internal/tick"

update_cmd=(
  gcloud scheduler jobs update http "$JOB_NAME"
  --project "$PROJECT_ID"
  --location "$REGION"
  --schedule='* * * * *'
  --time-zone='Etc/UTC'
  --uri="$URI"
  --http-method=POST
  --oidc-service-account="$SCHEDULER_SERVICE_ACCOUNT"
  --oidc-token-audience="$WORKER_URL"
  --attempt-deadline=900s
)
create_cmd=(
  gcloud scheduler jobs create http "$JOB_NAME"
  --project "$PROJECT_ID"
  --location "$REGION"
  --schedule='* * * * *'
  --time-zone='Etc/UTC'
  --uri="$URI"
  --http-method=POST
  --oidc-service-account="$SCHEDULER_SERVICE_ACCOUNT"
  --oidc-token-audience="$WORKER_URL"
  --attempt-deadline=900s
)

printf 'Required IAM binding (run once with an authorized operator):\n'
printf 'gcloud run services add-iam-policy-binding %q --project %q --region %q --member=%q --role=roles/run.invoker\n' "$SERVICE" "$PROJECT_ID" "$REGION" "serviceAccount:$SCHEDULER_SERVICE_ACCOUNT"
printf '\nScheduler update command:\n'
printf '$'; printf ' %q' "${update_cmd[@]}"; printf '\n'

if [[ "$DRY_RUN" == "0" ]]; then
  if ! "${update_cmd[@]}"; then
    printf '\nScheduler job update failed; attempting create.\n'
    "${create_cmd[@]}"
  fi
else
  printf '\nDRY_RUN=1: no scheduler or IAM resource was changed.\n'
fi
