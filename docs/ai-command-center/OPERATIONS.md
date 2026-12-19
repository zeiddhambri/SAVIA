# SAVIA Command Center — operator guide

## Access

1. Sign in to SAVIA using an account whose database role is `admin`.
2. Open the Administration area and select Command Center.
3. The server checks the Firebase identity and the database role on every Command Center API request. Hiding the menu is not considered security.

## Create and run a mission

1. Open **Missions**.
2. Enter a concise title and a bounded task description. Do not include student names, contact details, grades tied to identifiable students, private conversations, credentials or secrets. The server rejects common personal-data patterns in mission input and screens generated output, but this is a safety layer—not permission to submit personal data.
3. Select the team and grade, then choose an agent. Selecting COMMANDER lets it assign up to two specialists from that team; choosing a specialist runs that specialist directly. Add a subject code when useful. For Intelligence Team agents, SAVIA retrieves only published curriculum lessons and domains for that grade/subject; no learner records are loaded. For Intelligence Team agents, SAVIA retrieves only published curriculum lessons and domains for that grade/subject; no learner records are loaded.
4. Save the mission as a draft.
5. Select **Lancer l’agent IA** to execute the text-only Gemini task.
6. Review the summary, deliverable, assumptions and risks shown in the mission card.

A mission can be launched once in this first implementation. The backend claims it inside a PostgreSQL transaction protected by a transaction-scoped advisory lock before calling Gemini; simultaneous requests for the same mission receive HTTP 409 and cannot create duplicate model calls. A failed or abandoned `mission.started` remains blocked from automatic retry until an administrator investigates and performs a separately reviewed recovery. A failed mission is recorded in the audit feed.

## Request sensitive approval

Use **Validations** to record a sensitive operation requiring an independent decision. The requester cannot approve their own request. The decision is recorded as an audit event and does not itself execute a merge, migration, publication or deployment.

## Runtime configuration

- Gemini must be configured server-side through `GEMINI_API_KEY`.
- Never place the Gemini key in frontend variables, prompts, logs or mission descriptions.
- Agent execution uses the existing server-side model integration and is rate-limited per authenticated user.
- Intelligence Team missions receive a bounded context of published curriculum material for the selected grade and subject. COMMANDER performs bounded delegation to at most two specialists in the selected team. The current runtime is text-only and has no external tools.
- The quality workflow runs `bun install --frozen-lockfile`, `bun run lint` and `bun run build`.

## Operational boundaries

- Build agents cannot read student records or private tutoring conversations.
- Intelligence agents in the Command Center currently receive only the mission text entered by the administrator; no student profile is loaded.
- No autonomous production changes, repository writes, database writes beyond audit events, publication or deployment are enabled.
- L1/L2 ordinary reversible work may proceed without owner interruption. L3/L4 sensitive work remains gated.
- Check the activity feed and server logs when a mission fails. Do not retry repeatedly; rate limits are in place.

## Known limitations for the first milestone

- Missions, starts, completions and failures are stored as audit events rather than a dedicated mission table.
- Mission history is loaded from the most recent 100 events; approval decisions search the most recent 200.
- Mission execution is one-shot and text-only; no tool calling, agent-to-agent handoff, file patch generation or autonomous branch commits are enabled.
- PostgreSQL-backed mission-claim concurrency and self-service role/consent policy regression tests run in CI. Live Firebase/API authorization tests and the independent two-admin approval test must still be completed in the target environment before merging.
- Parent and teacher role assignment is not self-service: it must be granted through a trusted administrative workflow. Self-service profile updates cannot change account roles or assert parental consent.


## Always-on background agents

The curriculum-review background worker is a separate private Cloud Run service. It is not the same as the administrator-triggered, synchronous Command Center. It is also distinct from the Command Center mission worker documented in `infra/gcp/WORKER-DEPLOYMENT.md`:
- Cloud Scheduler calls the worker's `/internal/tick` endpoint every minute using OIDC.
- Cloud Run must disable unauthenticated invocation; only the dedicated Scheduler service account receives `roles/run.invoker`.
- A durable PostgreSQL `agent_tasks` queue provides idempotent scheduling, row-level claims, leases, retries and results.
- The first recurring agents review published curriculum quality and snapshot curriculum coverage. They do not receive learner records and cannot publish changes.
- Keep at least one Cloud Run instance warm for 24/7 availability. This has a continuous infrastructure cost.

Follow `docs/ai-command-center/ALWAYS-ON-AGENT-FLEET.md` and `infra/gcp/README-OPERATIONS.md` for curriculum-worker deployment and IAM requirements. Apply migrations 001–005 before deploying that worker. The separate Command Center mission worker uses migrations 006–007 and its own deployment procedure. The scripts default to `DRY_RUN=1`; review their output before any cloud change.
