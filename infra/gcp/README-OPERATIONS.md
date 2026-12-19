# SAVIA GCP background worker operations

This runbook provisions the private curriculum-review agent worker described in `worker.ts`. All scripts default to dry-run mode.

## Important: SAVIA has two distinct background workers

Do not conflate these services or reuse their database roles, secrets, images or deployment scripts:

- **Command Center mission worker**: executes administrator-approved BUILD / INTELLIGENCE missions from `command_center_jobs`; heartbeat registry is `command_center_workers`. Its schema is migrations `006_command_center_durable_jobs.sql` and `007_command_center_worker_heartbeats.sql`. Its dedicated deployment guide is `infra/gcp/WORKER-DEPLOYMENT.md`.
- **Curriculum-review agent worker**: executes bounded recurring quality reviews and official-source monitoring from `agent_tasks`; its process is `worker.ts`. Its schema and role are migrations `001_agent_tasks.sql` through `005_unique_family_link_constraints.sql`.

Each worker requires its own runtime identity and least-privilege database role. The Command Center worker's `savia_worker` role must not be reused by the curriculum worker's `savia_agent_worker` role. The services have separate operational lifecycles and smoke tests.

## Queue and authentication design

SAVIA uses the PostgreSQL `agent_tasks` table as the durable work queue and Cloud Scheduler as a one-minute OIDC trigger. Cloud Tasks is not part of this design. There is no shared worker HTTP secret: Cloud Run IAM validates the Scheduler service-account identity, and the worker reads only its two named Secret Manager secrets (Gemini key and dedicated DB password).

## Required variables

### Deployment

- `PROJECT_ID`: target Google Cloud project.
- `REGION`: Cloud Run and Cloud Scheduler region.
- `ARTIFACT_IMAGE`: full Artifact Registry image tag.
- `WORKER_RUNTIME_SA`: dedicated runtime service account email.
- `SQL_HOST`, `SQL_DB_NAME`: existing application database connection values.
- `SQL_WORKER_USER`: dedicated database role created by migration 002 (default role name `savia_agent_worker`).
- `SQL_WORKER_PASSWORD_SECRET`: Secret Manager secret name holding the dedicated worker database-role password.
- `GEMINI_API_KEY_SECRET`: Secret Manager secret name holding the Gemini API key.
- Optional: `SERVICE` (default `savia-agent-worker`).
- Optional: `VPC_CONNECTOR` when Cloud SQL is reachable only through a Serverless VPC Access connector.

### Scheduler

- `PROJECT_ID`, `REGION`.
- `WORKER_URL`: Cloud Run URL returned after deployment.
- `SCHEDULER_SERVICE_ACCOUNT`: dedicated service account used for OIDC invocation.
- Optional: `JOB_NAME` (default `savia-agent-worker-minute`).

## One-time database migration

Apply migrations 001–005 for the curriculum-review agent worker, in numeric order, to the target database using the approved Cloud SQL connection path and a database administrator identity. Migrations 006–007 belong to the separate Command Center mission worker and are documented in `infra/gcp/WORKER-DEPLOYMENT.md`; apply those only when staging that service. Example after opening an authorized Cloud SQL Auth Proxy or private network connection:

```bash
psql "host=$SQL_HOST dbname=$SQL_DB_NAME user=$SQL_ADMIN_USER sslmode=require" \
  -v ON_ERROR_STOP=1 -f infra/gcp/migrations/001_agent_tasks.sql
```

Apply the second migration as well:
```bash
psql "host=$SQL_HOST dbname=$SQL_DB_NAME user=$SQL_ADMIN_USER sslmode=require" \
  -v ON_ERROR_STOP=1 -f infra/gcp/migrations/002_agent_worker_least_privilege.sql
```

Apply the curriculum provenance migration:
```bash
psql "host=$SQL_HOST dbname=$SQL_DB_NAME user=$SQL_ADMIN_USER sslmode=require" \
  -v ON_ERROR_STOP=1 -f infra/gcp/migrations/003_curriculum_provenance.sql
```

Apply the fail-closed consent provenance migration. Legacy consent rows are marked `legacy_unknown` and do not count as explicit consent until a parent reaffirms them through the SAVIA consent controls:
```bash
psql "host=$SQL_HOST dbname=$SQL_DB_NAME user=$SQL_ADMIN_USER sslmode=require" \
  -v ON_ERROR_STOP=1 -f infra/gcp/migrations/004_fail_closed_consent_provenance.sql
```

Apply the family-link uniqueness migration. It deliberately aborts if duplicate historical family codes or student links are found; reconcile those records before retrying:
```bash
psql "host=$SQL_HOST dbname=$SQL_DB_NAME user=$SQL_ADMIN_USER sslmode=require" \
  -v ON_ERROR_STOP=1 -f infra/gcp/migrations/005_unique_family_link_constraints.sql
```

Grant the existing SAVIA API database role read-only access to the queue so the admin Command Center can display worker status:
```bash
psql "host=$SQL_HOST dbname=$SQL_DB_NAME user=$SQL_ADMIN_USER sslmode=require" \
  -v ON_ERROR_STOP=1 -c "GRANT SELECT ON TABLE public.agent_tasks TO \"$SQL_USER\";"
```

Supply the migration administrator password through a secure prompt or approved secret injection. Do not place it in command-line arguments, shell history or repository files. Then set the new role password interactively in psql with `\password savia_agent_worker`; store the same value in the dedicated Secret Manager secret. Confirm the table, indexes and role grants before deploying the worker.

## Service account boundaries

Use separate service accounts and database identities for each worker. The curriculum-review agent worker uses:
- Worker runtime identity: read only the named Gemini API key and worker database password secrets; grant only the network/database connectivity permissions required by the existing SQL topology.
- Worker database role: read only published lesson and referential provenance records and perform CRUD only on `agent_tasks`; it has no grants on learner, parent, teacher, messaging, assessment, subscription or payment tables.
- Scheduler identity for the curriculum-review worker: no database or Gemini access; only `roles/run.invoker` on that worker's Cloud Run service.

The separate Command Center mission worker uses its own runtime service account, database role and Cloud Run service as specified in `infra/gcp/WORKER-DEPLOYMENT.md`. Never broaden either role to make the other worker function.

The least-privilege IAM helper binds the runtime identity only to the two named secrets and grants the Scheduler identity `roles/run.invoker` only on the worker service. Review it in dry-run mode first:

```bash
export PROJECT_ID=...
export REGION=...
export WORKER_RUNTIME_SA=...
export SCHEDULER_SERVICE_ACCOUNT=...
export SQL_WORKER_PASSWORD_SECRET=...
export GEMINI_API_KEY_SECRET=...
DRY_RUN=1 bash infra/gcp/setup-worker-iam.sh
DRY_RUN=0 bash infra/gcp/setup-worker-iam.sh
```

Grant secret access at the individual secret level, not project-wide. Do not grant Owner, Editor or broad service-account impersonation roles.

## Deploy worker

```bash
export PROJECT_ID=...
export REGION=...
export ARTIFACT_IMAGE=REGION-docker.pkg.dev/PROJECT/REPOSITORY/savia-worker:VERSION
export WORKER_RUNTIME_SA=...
export SQL_HOST=...
export SQL_WORKER_USER=savia_agent_worker
export SQL_DB_NAME=...
export SQL_WORKER_PASSWORD_SECRET=...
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

The official-source watcher makes read-only HTTPS GET requests to a fixed allowlist of `education.gouv.fr` and `eduscol.education.gouv.fr` pages. If all worker egress is routed through a VPC, provide Cloud NAT or an equivalent approved outbound path for those domains. It stores content hashes and change alerts, not full page copies.



## Verify and operate

- Check Cloud Run logs for `worker_started` and `agent_task_failed`.
- Confirm the admin Command Center reports a fresh worker heartbeat (updated every minute); a reachable queue database alone does not prove the worker is online.
- Confirm Scheduler reports successful invocations each minute.
- Confirm `agent_tasks` receives three AI reviews every six hours (pedagogy, assessment and accessibility), one daily coverage snapshot, one daily allowlisted official-source watch and a fleet-health snapshot every six hours.
- Confirm completed tasks contain only aggregate curriculum findings, not learner data.
- Monitor queue age, retry count, failed tasks, 5xx rates, Gemini quota and billing.
- If Gemini is unavailable, curriculum quality jobs retry at most three times and then fail visibly. The non-AI coverage snapshot remains independent.
- To pause the fleet, disable the Scheduler job. Do not delete task rows or disable the worker service as a first response.

## Safety constraints

- Never make the worker service public.
- Never pass learner-identifiable data or private tutoring conversations to the background agents.
- Never add autonomous publishing, role changes, payments, messaging or production deployment to the worker allow-list without a separate threat model and human approval.
- The worker only writes its own queue status/results. It does not mutate lessons, learner profiles, grades, subscriptions or payment records.
