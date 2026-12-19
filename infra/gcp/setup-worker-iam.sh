#!/usr/bin/env bash
set -euo pipefail

: "${PROJECT_ID:?Set PROJECT_ID}"
: "${REGION:?Set REGION}"
: "${SERVICE:?Set SERVICE (default savia-agent-worker)}"
: "${WORKER_RUNTIME_SA:?Set WORKER_RUNTIME_SA}"
: "${SCHEDULER_SERVICE_ACCOUNT:?Set SCHEDULER_SERVICE_ACCOUNT}"
: "${SQL_WORKER_PASSWORD_SECRET:?Set SQL_WORKER_PASSWORD_SECRET}"
: "${GEMINI_API_KEY_SECRET:?Set GEMINI_API_KEY_SECRET}"

DRY_RUN="${DRY_RUN:-1}"
COMMANDS=(
  "gcloud secrets add-iam-policy-binding $SQL_WORKER_PASSWORD_SECRET --project $PROJECT_ID --member=serviceAccount:$WORKER_RUNTIME_SA --role=roles/secretmanager.secretAccessor"
  "gcloud secrets add-iam-policy-binding $GEMINI_API_KEY_SECRET --project $PROJECT_ID --member=serviceAccount:$WORKER_RUNTIME_SA --role=roles/secretmanager.secretAccessor"
  "gcloud run services add-iam-policy-binding $SERVICE --project $PROJECT_ID --region $REGION --member=serviceAccount:$SCHEDULER_SERVICE_ACCOUNT --role=roles/run.invoker"
)

for command in "${COMMANDS[@]}"; do
  printf '\n$ %s\n' "$command"
  if [[ "$DRY_RUN" == "0" ]]; then
    read -r -a args <<< "$command"
    "${args[@]}"
  fi
done

if [[ "$DRY_RUN" != "0" ]]; then
  printf '\nLeast-privilege IAM bindings applied. Verify the service and secret policies.\n'
else
  printf '\nDRY_RUN=1: no IAM policy was changed.\n'
fi
