# SAVIA — Always-on background agent fleet

## Objective

Turn the on-demand Command Center into a durable, continuously scheduled agent service while keeping production changes, learner data and official curriculum publication under human control.

## Worker boundary

This document describes only the curriculum-review agent worker (`worker.ts`, `agent_tasks`, and the dedicated `savia_agent_worker` database role). SAVIA also has a separate Command Center mission worker that executes administrator-approved missions from `command_center_jobs` and reports liveness through `command_center_workers`. That service has its own deployment guide (`infra/gcp/WORKER-DEPLOYMENT.md`), migrations 006–007, runtime identity and database role. Do not share service accounts, secrets, database roles or deployment commands between the two workers.

## Runtime topology

```
Cloud Scheduler (every minute, OIDC)
        |
        v
Private Cloud Run service: savia-agent-worker (min instances = 1)
        |
        +--> PostgreSQL durable queue: agent_tasks
        |       - idempotent daily enqueue keys
        |       - row-level claims with FOR UPDATE SKIP LOCKED
        |       - 20-minute processing leases
        |       - max 3 attempts with exponential retry
        |       - bounded batch size (default 2, maximum 3)
        |
        +--> Gemini API (server-side secret only)
        |
        +--> task results and audit-friendly status in agent_tasks
        +--> per-instance worker heartbeat for liveness monitoring
```

Cloud Scheduler invokes the worker once per minute. Cloud Run keeps at least one worker instance warm. The worker is event-driven, not an unrestricted agent loop: it wakes for a bounded tick, claims durable work, performs only allow-listed tasks and exits the request. This provides 24/7 service availability without allowing an unbounded model loop.

## Initial autonomous agents

| Agent | Cadence | Scope | Writes |
|---|---|---|---|
| PEDAGO_QUALITY | Every 6 hours | Review up to twelve published lessons for objectives, prerequisites, progression and age fit | Findings only |
| ASSESSMENT_QUALITY | Every 6 hours | Review exercise validity, expected answers, corrections and assessment criteria | Findings only |
| ACCESSIBILITY | Every 6 hours | Review readability, cognitive load, inclusion and accessible activity design | Findings only |
| CURRICULUM_DATA | Daily | Snapshot published lesson coverage by grade and subject | Aggregate snapshot |
| OFFICIAL_SOURCE_WATCH | Daily | Hash-check an allowlist of official Ministry/Eduscol curriculum and homologation pages | Source-change alerts only |
| FLEET_MONITOR | Every 6 hours | Monitor queue state and backlog | Aggregate snapshot |

No agent receives student names, account IDs, grades linked to an identifiable child, private tutoring conversations, parent messages, payment records or credentials. No agent can publish content, alter a grade, message a family, change permissions, deploy code or access GitHub.

## AEFE product doctrine

SAVIA must not equate a generic AI-generated lesson with official AEFE alignment. The product should progressively build a versioned curriculum knowledge layer with:
- French national curriculum references by cycle and grade, with effective dates and source URLs.
- AEFE school context, without claiming that AEFE is a separate national curriculum.
- Competency maps, prerequisites, learning objectives and progression sequences.
- French, Arabic and English language support, with age-appropriate literacy and language pathways.
- Tunisia-specific contextual examples only where pedagogically relevant and clearly distinguished from official curriculum requirements.
- DNB and baccalauréat preparation pathways, assessment rubrics and exam-style practice.
- Accessibility, differentiated instruction, dyslexia-friendly presentation and low-bandwidth mobile experiences.
- Explicit source provenance, curriculum versioning and human pedagogical sign-off.

Official alignment claims must be backed by a referenced source, curriculum version and human review. The quality agent can flag issues; it cannot certify compliance or publish revisions.

## Reliability and safety controls

- The worker Cloud Run service must use `--no-allow-unauthenticated`.
- Grant `roles/run.invoker` only to the dedicated Cloud Scheduler service account.
- Runtime service account receives access only to the named Gemini and database secrets, plus the minimum database/network permissions.
- Queue claims are transactional and use `SKIP LOCKED`; duplicate Scheduler invocations do not claim the same active task.
- Expired leases can be reclaimed. Failures use bounded exponential backoff and stop after three attempts. Exhausted expired leases are marked failed. Worker instance IDs are unique and heartbeats distinguish a reachable queue database from a live worker.
- Task payloads must be non-identifying. Results are recommendations, not publication instructions.
- Keep a minimum of one Cloud Run instance for warm availability; cap maximum instances and batch size to bound cost.
- Alert on repeated failures, oldest pending task age, model errors, missing secrets and unexpected task types.
- Do not enable broad agent tools, shell access, arbitrary network access or direct production writes.

## Deploy sequence

1. Apply curriculum-worker migrations `001_agent_tasks.sql` through `005_unique_family_link_constraints.sql` in numeric order against the intended Cloud SQL database using an authorized database operator. Apply Command Center worker migrations `006_command_center_durable_jobs.sql` and `007_command_center_worker_heartbeats.sql` only for that separate service, following `infra/gcp/WORKER-DEPLOYMENT.md`.
2. Create the Gemini API key and database password secrets in Secret Manager. Never put secret values in GitHub or shell history.
3. Grant the worker runtime service account Secret Manager access to only those named secrets and the required database connectivity.
4. Set the project, region, artifact image, service account and database connection variables; run `DRY_RUN=1 bash infra/gcp/deploy-worker-cloudrun.sh`.
5. Review the exact Cloud Build and Cloud Run commands. Run with `DRY_RUN=0` only in the intended project and region.
6. Grant `roles/run.invoker` on the worker service to the dedicated Scheduler service account.
7. Run `DRY_RUN=1 bash infra/gcp/setup-worker-scheduler.sh`, review the OIDC audience and target URL, then run with `DRY_RUN=0`.
8. Verify the private worker tick, queue rows, task completion and Cloud Logging. Do not enable student-data tasks until a separate privacy/security review is complete.

## Cost model

The worker's minimum-one-instance setting creates a continuous Cloud Run baseline cost. Gemini spend is bounded by three specialist reviews every six hours (up to twelve Gemini calls per day), each using a rotating sample of up to twelve published lessons, and a maximum three-attempt retry policy. The coverage snapshot, official-source watch and fleet monitor do not call Gemini. Completed and failed task rows are retained for 60 days. Before production activation, configure Google Cloud budgets, Gemini quotas and alerting. Revisit min-instance settings if the required availability target does not justify the always-warm cost.

## Current implementation boundary

This branch adds the worker process, queue service/schema, SQL migration, private Cloud Run build/deploy scripts and Scheduler setup script. It does not create secrets, modify IAM, apply the migration, deploy a service, create a Scheduler job or move production traffic. Those actions require access to the target Google Cloud project and an explicit operational change window.


## Parental consent provenance

The consent model defaults all child-data, AI-tutor and teacher-sharing permissions to denied. A consent record is considered effective only when it is explicitly marked `parent_action`; historical rows are migrated as `legacy_unknown` and do not authorize processing until a parent reaffirms them. The AI tutor and exercise-check routes fail closed without a linked family, the parent-controlled tutor toggle, and explicit `ai_tutor` plus `data_processing` consent.


Family-link integrity is enforced at database level with unique partial indexes on non-empty family codes and linked student accounts. Migration 005 aborts if historical duplicates exist; it does not silently choose or unlink a child.
