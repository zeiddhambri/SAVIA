#!/usr/bin/env bash
set -euo pipefail

: "${PROJECT_ID:?Set PROJECT_ID}"
: "${REGION:?Set REGION}"
: "${WORKER_URL:?Set WORKER_URL from the deployed Cloud Run service}"
: "${SCHEDULER_SERVICE_ACCOUNT:?Set SCHEDULER_SERVICE_ACCOUNT}"

JOB_NAME="${JOB_NAME:-savia-agent-worker-minute}"
DRY_RUN="${DRY_RUN:-1}"
URI="${WORKER_URL%/}/internal/tick"

UPDATE_COMMAND="gcloud scheduler jobs update http ${JOB_NAME} --project ${PROJECT_ID} --location ${REGION} --schedule='* * * * *' --time-zone='Etc/UTC' --uri=${URI} --http-method=POST --oidc-service-account=${SCHEDULER_SERVICE_ACCOUNT} --oidc-token-audience=${WORKER_URL} --attempt-deadline=900s --max-backoff=300s"
CREATE_COMMAND="gcloud scheduler jobs create http ${JOB_NAME} --project ${PROJECT_ID} --location ${REGION} --schedule='* * * * *' --time-zone='Etc/UTC' --uri=${URI} --http-method=POST --oidc-service-account=${SCHEDULER_SERVICE_ACCOUNT} --oidc-token-audience=${WORKER_URL} --attempt-deadline=900s"

printf 'Required IAM binding (run once with an authorized operator):\n'
printf 'gcloud run services add-iam-policy-binding %s --project %s --region %s --member=serviceAccount:%s --role=roles/run.invoker\n' "${SERVICE:-savia-agent-worker}" "$PROJECT_ID" "$SCHEDULER_SERVICE_ACCOUNT"
printf '\n$ %s\n' "$UPDATE_COMMAND"
if [[ "$DRY_RUN" == "0" ]]; then
  if ! eval "$UPDATE_COMMAND"; then
    printf '\nScheduler job not found; creating it.\n'
    eval "$CREATE_COMMAND"
  fi
else
  printf '\nDRY_RUN=1: no scheduler or IAM resource was changed.\n'
fi
