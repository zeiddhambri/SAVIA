# SAVIA Command Center worker — controlled deployment

The worker is a separate process from the web API. The API validates and enqueues admin-approved missions; the worker claims durable jobs from Cloud SQL, executes the configured agent, and commits results with a fencing lease. Jobs survive browser closure and web-process restarts.

## What is included

- PostgreSQL queue table: migration 006.
- Worker heartbeat registry: migration 007; the admin Command Center displays online/offline status from fresh heartbeats.
- Idempotent enqueue keyed by mission and idempotency key.
- Atomic worker claim with PostgreSQL row locking and SKIP LOCKED.
- Expiring leases with heartbeat renewal and fencing tokens.
- Bounded retries with exponential delay and dead-letter state.
- Admin-only enqueue, status and cancellation endpoints.
- Worker health endpoints at /healthz and /readyz.
- Sequential processing per worker instance; no external tools are enabled for agents.
- Queue capacity is bounded at 100 pending jobs globally and 10 per admin; the short enqueue transaction serializes quota checks.

## Preconditions

Do not deploy until all of these are true:

1. A staging Cloud SQL backup exists and migrations 006 and 007 have been reviewed and applied to staging.
2. The worker runtime service account has Cloud SQL Client and Secret Manager Secret Accessor.
3. The image is built from the same reviewed Git commit as the web API.
4. GEMINI_API_KEY and SQL_PASSWORD exist in Secret Manager; never place secret values in shell history, Git, build substitutions or logs.
5. The staging web API and worker use the same Cloud SQL database and schema version.
6. A staging admin account can enqueue a test mission and retrieve its completed result.

## Build

Set shell variables locally (do not commit actual values):

```bash
export PROJECT_ID="your-gcp-project"
export REGION="europe-west1"
export AR_REPOSITORY="savia"
export IMAGE="$REGION-docker.pkg.dev/$PROJECT_ID/$AR_REPOSITORY/savia-command-center-worker:$(git rev-parse --short HEAD)"
```

Create the Artifact Registry Docker repository if it does not exist, then build and push:

```bash
gcloud builds submit \
  --project "$PROJECT_ID" \
  --region "$REGION" \
  --config cloudbuild.worker.yaml \
  --substitutions="_IMAGE=$IMAGE" .
```

## Runtime identity and secrets

Create a dedicated service account, for example `savia-worker-runtime@$PROJECT_ID.iam.gserviceaccount.com`. Grant only:

- `roles/cloudsql.client`
- `roles/secretmanager.secretAccessor` on the specific Gemini and database-password secrets (prefer secret-level IAM bindings).

Do not reuse the web app's default service account. Do not grant project Editor or Owner.

## Database least privilege

Use a dedicated PostgreSQL role for the worker rather than the web application's database user. After the role is created and its password is stored in Secret Manager, grant only the worker's required access (adjust sequence names if the schema uses different names):

```sql
GRANT CONNECT ON DATABASE savia_staging TO savia_worker;
GRANT USAGE ON SCHEMA public TO savia_worker;

GRANT SELECT, INSERT, UPDATE ON TABLE public.command_center_jobs TO savia_worker;
GRANT SELECT, INSERT ON TABLE public.audit_logs TO savia_worker;

GRANT SELECT, INSERT, UPDATE ON TABLE public.command_center_workers TO savia_worker;
GRANT INSERT ON TABLE public.ai_usage_logs TO savia_worker;

GRANT SELECT ON TABLE
  public.pedagogical_referentials,
  public.learning_domains,
  public.pedagogical_lessons
TO savia_worker;

GRANT USAGE, SELECT ON SEQUENCE
  public.audit_logs_id_seq,
  public.ai_usage_logs_id_seq
TO savia_worker;
```

Do not grant the worker access to student profiles, parent/child records, private messages, assessments or raw learner activity. The worker only receives a validated mission payload and published curriculum context.

## Staging deployment

Replace the instance connection name and non-secret database identifiers with the actual staging values:

```bash
export INSTANCE_CONNECTION_NAME="$PROJECT_ID:$REGION:YOUR_STAGING_INSTANCE"
export WORKER_SERVICE_ACCOUNT="savia-worker-runtime@$PROJECT_ID.iam.gserviceaccount.com"
export SQL_USER="savia_worker"
export SQL_DB_NAME="savia_staging"

gcloud run deploy savia-command-center-worker \
  --project "$PROJECT_ID" \
  --region "$REGION" \
  --platform managed \
  --image "$IMAGE" \
  --service-account "$WORKER_SERVICE_ACCOUNT" \
  --add-cloudsql-instances "$INSTANCE_CONNECTION_NAME" \
  --port 8080 \
  --cpu 1 \
  --memory 1Gi \
  --concurrency 1 \
  --min-instances 1 \
  --max-instances 1 \
  --timeout 3600 \
  --no-cpu-throttling \
  --no-allow-unauthenticated \
  --set-env-vars "SQL_HOST=/cloudsql/$INSTANCE_CONNECTION_NAME,SQL_USER=$SQL_USER,SQL_DB_NAME=$SQL_DB_NAME,SAVIA_WORKER_POLL_MS=2500,SAVIA_WORKER_LEASE_SECONDS=900" \
  --set-secrets "GEMINI_API_KEY=savia-gemini-api-key:latest,SQL_PASSWORD=savia-db-password:latest"
```

The runtime service account must have access to the exact secrets referenced above. If the database password secret already exists under another approved name, use that existing name rather than creating a duplicate.

## Smoke test

1. Confirm Cloud Run reports one healthy instance and `/healthz` returns HTTP 200.
2. Confirm `/readyz` returns HTTP 200.
3. From the authenticated SAVIA admin Command Center, enqueue a non-sensitive BUILD test mission.
4. Confirm the job transitions queued → running → completed.
5. Confirm the mission event journal contains mission.queued, mission.started and mission.completed.
6. Confirm duplicate enqueue returns the existing job and does not create a second execution.
7. Confirm the worker heartbeat appears online in the Command Center and becomes offline after the worker is stopped.
8. Stop the worker during a disposable test job; confirm lease expiry permits a new worker to reclaim it and the stale lease cannot commit.
9. Force a disposable test failure; confirm bounded retries and dead-letter state.

Do not run destructive tests against production.

## Operations and rollback

- Monitor Cloud Run instance health, queue depth by status, job age, retry count, dead-letter count, Gemini usage and database connection saturation.
- A dead-letter job is not silently replayed. Investigate the recorded failure, then create a new reviewed mission with a new mission ID.
- Cancellation fences the worker from committing a result; it cannot guarantee interruption of a Gemini request already in flight, so a cancellation may still incur that request's cost.
- To pause execution, set the worker minimum instances to 0 or disable the service. Queued rows remain durable in Cloud SQL.
- To roll back code, deploy the previous reviewed image. Do not drop the queue table during rollback.
- Keep migration 006 additive. Do not delete queued/running jobs during deployment rollback.
- The worker has no student-record access and no external tool execution. Any future expansion requires a separate permission and data-governance review.
- This worker uses Cloud SQL as the durable queue and polls under row leases; Cloud Tasks is not part of this implementation and is not required for its correctness.

## Production boundary

This file documents the deployment procedure; it does not mean the worker is deployed. Production deployment, production migrations, IAM grants, secrets and traffic changes require the project owner's explicit release approval.
