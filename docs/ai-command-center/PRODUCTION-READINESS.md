# SAVIA — Production activation readiness

Status: preparation only. No production secret, Cloud Run setting, database object or live service has been changed.

## Verified repository facts

- The Command Center is delivered on `feature/command-center-foundation` and exposes authenticated, database-admin-only mission APIs.
- The initial runtime executes Gemini synchronously from an administrator-triggered HTTP request. It is text-only and exposes no shell, GitHub, deployment, external web or student-record tools to the model.
- `GEMINI_API_KEY` is read server-side by `getGeminiClient()`. The model currently configured in the runtime is `gemini-4-hydrogen`.
- The application database connection currently expects `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD` and `SQL_DB_NAME`.
- The `feature/always-on-agent-fleet` branch now contains a separate worker service (`worker.ts`), durable PostgreSQL task queue, SQL migration, Cloud Run build/deploy scripts, Cloud Scheduler setup script and operations runbooks. The design uses Cloud Scheduler OIDC to trigger a private Cloud Run worker every minute; it does not use Cloud Tasks.

## Important distinction: on-demand agents vs. 24/7 agents

The current 27-agent registry is a set of specialist profiles executed on demand by an authenticated administrator. It is not a continuously running agent fleet. The curriculum-review worker implementation and infrastructure scripts are present on the feature branch, but no production worker, Scheduler job or recurring agent execution has been deployed or verified. SAVIA also has a separate Command Center mission worker with its own queue/heartbeat schema (migrations 006–007), deployment guide and runtime identity; readiness for one worker does not establish readiness for the other.

Do not activate Cloud Scheduler or deploy the worker until PR #13 has been reviewed, curriculum-worker migrations 001–005 are applied in staging, least-privilege IAM is verified, Gemini smoke tests pass, budgets/alerts are configured and the admin heartbeat confirms stable operation. The queue implementation already includes idempotent task handling, bounded retries, lease expiry and terminal failure states; tenant-specific jobs are deliberately not enabled.

## Production activation gates

### Gate A — application security

- Merge and validate the security PR that adds atomic mission claims and blocks self-service role/parental-consent mutation.
- Complete route × role × ownership review for parent-child, teacher-class and student-owned resources.
- Complete child-safety and prompt-injection evaluations for the AI tutor and Intelligence Team.
- Complete payment webhook/signature/idempotency review before enabling commercial production flows.
- Verify Firebase admin identity and database role checks against staging accounts, including negative tests.

### Gate B — Gemini runtime

- Create or verify a dedicated production Gemini API key in Google Secret Manager. Never store the key in GitHub, source files, frontend variables or logs.
- Grant the Cloud Run runtime service account access only to the named Gemini secret and the database resources it needs.
- Map the secret to server-side `GEMINI_API_KEY`; verify the configured model is enabled for the key's Google project.
- Set project-level API quotas and billing alerts; retain the application's per-user rate limit and add a global budget/limit before broad exposure.
- Run a staging smoke test using a non-sensitive synthetic mission for each team; verify output parsing, failure handling, audit events and usage logging.

### Gate C — Cloud Run

- Identify the exact existing Cloud Run service, region, runtime service account, traffic allocation and current revision before any change.
- Confirm Cloud SQL connectivity and map `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME` through managed configuration/secrets.
- Confirm request timeout, instance concurrency, memory/CPU, minimum/maximum instances, health checks and rollback revision.
- Deploy a new revision with traffic initially held at zero or a controlled canary, then run authenticated smoke tests and inspect logs/metrics before shifting traffic.
- Roll back immediately on authorization failures, elevated 5xx rates, abnormal token spend or latency regressions.

## Actions requiring owner confirmation

- Creating, rotating, reading or changing production secrets.
- Changing Cloud Run service configuration or service-account IAM.
- Running production database migrations or data repair.
- Deploying a production revision or shifting live traffic.
- Enabling background scheduling, external processors or financial operations.

## Current status

- Security PR: pending CI and review.
- Live Firebase/API authorization tests: outstanding.
- Full route/ownership audit: outstanding.
- AI tutor child-safety evaluation: outstanding.
- Payment lifecycle audit: outstanding.
- Gemini secret configuration: not inspected or changed.
- Cloud Run service configuration: not inspected or changed.
- 24/7 worker/scheduler: implementation and dry-run scripts committed on `feature/always-on-agent-fleet`; migration, secrets, IAM, deployment and Scheduler activation remain outstanding.


## Always-on fleet implementation status

- Durable task table: `agent_tasks` schema and `infra/gcp/migrations/001_agent_tasks.sql`.
- Queue semantics: idempotent daily enqueue keys, PostgreSQL `FOR UPDATE SKIP LOCKED`, 10-minute leases, bounded retries and bounded batch processing.
- Initial recurring agents: PEDAGO_QUALITY, ASSESSMENT_QUALITY and ACCESSIBILITY (three reviews every six hours of rotating samples of up to twelve published lessons each), CURRICULUM_DATA (daily coverage snapshot), OFFICIAL_SOURCE_WATCH (daily allowlisted official-source monitoring) and FLEET_MONITOR (six-hour queue monitoring).
- Privacy: background payloads and model context must contain published curriculum content only; no learner or parent data is permitted.
- Runtime: private Cloud Run service, minimum one warm instance, Scheduler OIDC tick every minute. Continuous baseline cost must be budgeted.
- Agent outputs are advisory and require human pedagogical review. No autonomous publication or student-level intervention is enabled.
- The curriculum-review implementation is not live until migrations 001–005 are applied, its dedicated secrets and least-privilege IAM are configured, Cloud Run is deployed and Scheduler invocations plus task completions are observed.
- The separate Command Center mission worker requires migrations 006–007, its own dedicated role/secrets/service account and the smoke tests in `infra/gcp/WORKER-DEPLOYMENT.md`.
