# SAVIA Command Center — Architecture Decision Record

Status: first implementation increment in review; production activation remains gated by validation and security controls.
Repository: zeiddhambri/SAVIA
Working branch: feature/command-center-foundation
Baseline: main at a632fc838deea78c06f645cdc028d076e2910e99

## 1. Existing platform facts

The current application is a TypeScript application with:
- React 19 + Vite frontend.
- Express + TypeScript backend in server.ts.
- Gemini integration through @google/genai.
- Firebase Authentication; backend verifies Firebase ID tokens.
- PostgreSQL through pg + Drizzle ORM.
- Existing role checks in server.ts via requireRole; current roles include admin and content_manager.
- Existing admin endpoints for overview, users, monitoring, commercial and pedagogical operations.
- Existing student, parent, teacher, tutoring, pedagogy, campus and gamification services.

The Command Center must extend this platform rather than introduce a parallel identity system, database, or API server.

## 2. Target architecture

### Build Team (internal/admin only)
- COMMANDER: decomposes a human request into a mission plan and routes work.
- ARCHITECT: reviews architecture and proposes technical designs.
- DEVELOPER: produces code changes on isolated branches; never deploys to production.
- CREATIVE: proposes UI/UX and brand assets.
- QUALITY: reviews changes and runs defined test plans.
- STRATEGIST: researches product, adoption and business opportunities.

### Intelligence Team (student/parent/teacher experiences)
- TUTOR, PEDAGO, MATH, LANG, EXAM, PARENT, TEACHER, PROGRESS.
These agents are a separate product-facing domain. They must not receive access to Build Team tools, repository write access, admin data, or other users' private records.

## 3. Runtime and integration decision

Initial recommendation:
- Keep the existing Express API as the authenticated application boundary.
- Add a modular Command Center service layer under src/ai/command-center (or an equivalent folder chosen after full tree review).
- Use the existing Gemini integration for bounded, text-only agent runs; evaluate Google ADK for TypeScript only after a separate proof of concept and dependency review.
- Agent profiles are defined server-side in `src/ai/command-center/agentRuntime.ts`; the model receives no external tools in this first runtime.
- Keep agent definitions, tools, policies, and workflow orchestration separate from React UI components.
- Persist missions, mission events, approval requests, agent definitions and usage records in PostgreSQL via Drizzle.
- Expose an admin-only React workspace only after backend authorization is implemented.
- Keep Cloud Run deployment aligned with the existing SAVIA service until operational separation is justified.

Do not add a second Python service or new cloud resources in the first increment without an approved architecture and cost estimate.

## 4. Human approval and permissions

Permission tiers:
- L1: read-only analysis and recommendations; automatic.
- L2: draft artifacts and proposed code diffs on isolated branches; automatic.
- L3: production data changes, schema migrations, publishing, merge and deployment; explicit admin approval.
- L4: destructive operations, access-control changes, secret rotation, external spending or bulk export; explicit approval with a second confirmation and audit record.

Default-deny policy:
- Agents have no permissions unless explicitly granted.
- Build agents cannot access student personal data unless a narrowly scoped, approved test fixture is provided.
- Product-facing agents cannot access GitHub write tools or Command Center administration.
- Secrets are never placed in prompts, logs, agent memory, or client-side code.
- All tool calls are validated server-side; model output is not authorization.
- All missions and approval decisions are auditable.

## 5. Proposed data model (subject to schema review)

- ai_agents: id, key, name, team, description, model, status, policy_json, created_at, updated_at.
- ai_missions: id, title, objective, requester_user_id, team, status, priority, approval_level, created_at, updated_at.
- ai_mission_steps: id, mission_id, agent_id, sequence, input_json, output_json, status, started_at, completed_at.
- ai_approvals: id, mission_id, step_id, requested_by, decision, decision_by, decision_note, created_at, decided_at.
- ai_agent_events: id, mission_id, agent_id, event_type, payload_json, created_at.
- ai_usage: id, mission_id, agent_id, model, input_tokens, output_tokens, estimated_cost, created_at.

Use foreign keys, indexes, bounded JSON payloads, retention rules and row-level access checks where appropriate. Do not store raw student conversations in Build Team mission tables.

## 6. Proposed API surface

All routes require Firebase authentication and server-side admin role enforcement.
- GET /api/admin/ai/overview
- GET /api/admin/ai/agents
- GET /api/admin/ai/missions
- POST /api/admin/ai/missions
- GET /api/admin/ai/missions/:id
- POST /api/admin/ai/missions/:id/approve
- POST /api/admin/ai/missions/:id/reject
- POST /api/admin/ai/missions/:id/cancel

No public endpoint may create or execute Build Team missions.

## 7. First implementation increments

1. Complete route, role, database and frontend navigation review.
2. Add typed domain contracts and Drizzle schema for agents, missions, steps, approvals, events and usage.
3. Add admin-only read APIs and seed a static catalog of agents (no model calls).
4. Add Command Center UI with mission list, agent registry and approval inbox.
5. Add mission orchestration in dry-run mode with deterministic mock agents.
6. Integrate Gemini/ADK behind server-side policy gates.
7. Add tests, monitoring, quotas, retention and operational runbooks.

## 8. Acceptance criteria

- No changes to the production branch or production deployment.
- Existing login and user roles remain unchanged.
- Non-admin requests receive HTTP 403 for every Command Center endpoint.
- No agent can bypass server-side permissions by prompting.
- Mission creation and approval decisions are auditable.
- Destructive and production-impacting actions remain disabled by default.
- Build Team and Intelligence Team have separate tools, memory namespaces and data permissions.
- TypeScript build and existing test suite pass before any merge.

## 9. Explicit non-goals for the first release

- Autonomous commits to main.
- Autonomous merges or deployments.
- Direct production database writes by agents.
- Access to real student records for software development.
- Unbounded agent-to-agent loops or unrestricted web browsing.
