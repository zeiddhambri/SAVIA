# SAVIA GCP background worker operations

This runbook provisions the private worker infrastructure. All scripts default to dry-run mode.

## Required variables

### Deployment

- `PROJECT_ID`: target Google Cloud project.
- `REGION`: Cloud Run and Cloud Scheduler region.
- `ARTIFACT_IMAGE`: full Artifact Registry image tag.
- `WORKER_RUNTIME_SA`: dedicated runtime service account email.
- `SQL_HOST`, `SQL_USER`, `SQL_DB_NAME`: existing application database connection values.
- `SQL_PASSWORD_SECRET`: Secret Manager secret name holding the database password.
- `GEMINI_API_KEY_SECRET`: Secret Manager secret name holding the Gemini API key.
- Optional: `SERVICE` (default `savia-agent-worker`).\n- Optional: `VPC_CONNECTOR` when Cloud SQL is reachable only through a Serverless VPC Access connector.

### Scheduler

- `PROJECT_ID`, `REGION`.
- `WORKER_URL`: Cloud Run URL returned after deployment.
- `SCHEDULER_SERVICE_ACCOUNT`: dedicated service account used for OIDC invocation.
- Optional: `JOB_NAME` (default `savia-agent-worker-minute`).

## One-time database migration

Apply `migrations/001_agent_tasks.sql` to the target database using the approved Cloud SQL connection path and a migration-capable database identity. Example after opening an authorized Cloud SQL Auth Proxy or private network connection:

```bash
psql "host=$SQL_HOST dbname=$SQL_DB_NAME user=$SQL_ADMIN_USER sslmode=require" \
  -v ON_ERROR_STOP=1 -f infra/gcp/migrations/001_agent_tasks.sql
```

Supply the database password through a secure prompt or approved secret injection. Do not place it in command-line arguments, shell history or repository files. Confirm the table and indexes exist before deploying the worker.

## Service account boundaries

Use separate service accounts:
- Worker runtime identity: read only the named Gemini API key and database password secrets; grant only the network/database connectivity permissions required by the existing SQL topology.
- Scheduler identity: no database or Gemini access; only `roles/run.invoker` on the worker Cloud Run service.

Grant secret access at the individual secret level, not project-wide. Do not grant Owner, Editor or broad service-account impersonation roles.

## Deploy worker

```bash
export PROJECT_ID=...
export REGION=...
export ARTIFACT_IMAGE=REGION-docker.pkg.dev/PROJECT/REPOSITORY/savia-worker:VERSION
export WORKER_RUNTIME_SA=...
export SQL_HOST=...
export SQL_USER=...
export SQL_DB_NAME=...
export SQL_PASSWORD_SECRET=...
export GEMINI_API_KEY_SECRET=...

DRY_RUN=1 bash infra/gcp/deploy-worker-cloudrun.sh
```

Review project, region, image, service identity, database host and secret names. Then deploy in the approved change window:

```bash
DRY_RUN=0 bash infra/gcp/deploy-worker-cloudrun.sh
```

The service is deployed with unauthenticated invocation disabled, one minimum instance, a maximum of two instances, concurrency one and bounded request duration. If `SQL_HOST` is a private address, set `VPC_CONNECTOR` to the approved Serverless VPC Access connector; the script then enables private-ranges-only egress. The minimum instance creates continuous cost.

## Grant Scheduler invocation and configure the minute tick

After deployment, obtain the worker URL:

```bash
gcloud run services describe savia-agent-worker --project "$PROJECT_ID" --region "$REGION" --format='value(status.url)'
```

Grant the dedicated Scheduler identity permission to invoke only this service:

```bash
gcloud run services add-iam-policy-binding savia-agent-worker \
  --project "$PROJECT_ID" --region "$REGION" \
  --member="serviceAccount:$SCHEDULER_SERVICE_ACCOUNT" \
  --role="roles/run.invoker"
```

Then configure the OIDC Scheduler job:

```bash
export WORKER_URL=...
export SCHEDULER_SERVICE_ACCOUNT=...
DRY_RUN=1 bash infra/gcp/setup-worker-scheduler.sh
DRY_RUN=0 bash infra/gcp/setup-worker-scheduler.sh
```

The OIDC token audience must equal the worker service URL. Keep the Scheduler job in the intended project and region.

## Verify and operate

- Check Cloud Run logs for `worker_started` and `agent_task_failed`.\n- Confirm the admin Command Center reports a fresh worker heartbeat (updated every minute); a reachable queue database alone does not prove the worker is online.
- Confirm Scheduler reports successful invocations each minute.
- Confirm `agent_tasks` receives one idempotent daily curriculum quality task, one daily coverage snapshot and a fleet-health snapshot every six hours.
- Confirm completed tasks contain only aggregate curriculum findings, not learner data.
- Monitor queue age, retry count, failed tasks, 5xx rates, Gemini quota and billing.
- If Gemini is unavailable, curriculum quality jobs retry at most three times and then fail visibly. The non-AI coverage snapshot remains independent.
- To pause the fleet, disable the Scheduler job. Do not delete task rows or disable the worker service as a first response.

## Safety constraints

- Never make the worker service public.
- Never pass learner-identifiable data or private tutoring conversations to the background agents.
- Never add autonomous publishing, role changes, payments, messaging or production deployment to the worker allow-list without a separate threat model and human approval.
- The worker only writes its own queue status/results. It does not mutate lessons, learner profiles, grades, subscriptions or payment records.
