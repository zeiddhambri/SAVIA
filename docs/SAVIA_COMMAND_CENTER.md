# SAVIA — Command Center

> Product operating document. Updated: 2026-12-19. This document describes the current repository baseline and the next controlled delivery sequence.

## 1. Product north star

SAVIA is a multilingual (French, English, Arabic) learning platform for the AEFE pathway in Tunisia, CP through Terminale, designed to expand internationally. Brand promise: “Chaque jour, un pas vers la réussite.” The experience must remain playful, warm, accessible and inclusive, with two companion characters (a girl and a boy).

## 2. Repository baseline (verified 2026-12-19)

- Repository: https://github.com/zeiddhambri/SAVIA
- Default branch: main
- Existing application: React 19 + TypeScript + Vite, Express server, Firebase authentication, PostgreSQL/Drizzle data layer, Google GenAI SDK.
- Existing product areas visible in source: SAVIA Kids, SAVIA Campus, AEFE curriculum catalogue, AI tutor, interactive tools, AI resource generation, exam preparation, role dashboards, pricing/privacy and marketing pages.
- Existing data/service areas include pedagogy, tutor, gamification, campus, commercial subscriptions and payment-provider integrations.
- Existing deployment URL supplied by the product owner: https://untitled-33402469369.europe-west2.run.app/
- Existing scripts: dev, build, start, preview, clean, lint. No dedicated test script is currently declared in package.json.
- Latest inspected commit: a632fc838deea78c06f645cdc028d076e2910e99, a billing/payment integration change touching server, authentication, pricing, commercial services, schema and provider configuration.

## 3. Product principles

1. Evolve the existing codebase; do not rebuild without a documented technical reason.
2. Student safety and privacy are release blockers, not later enhancements.
3. AI is a tutor and teaching assistant, not an answer vending machine: scaffold, explain, check understanding and adapt difficulty.
4. Every learning activity should map to a grade, subject, competency, learning objective and assessment signal.
5. Parent and teacher dashboards must show actionable progress, not vanity metrics.
6. Mobile-first performance and accessibility are mandatory.
7. Never commit API keys, tokens, credentials, student personal data or production exports.

## 4. Command Center — operating model

The Command Center coordinates specialist workstreams. Agents may inspect, analyse, propose and prepare changes independently. Changes affecting authentication, authorization, student data, payments, production infrastructure, destructive migrations or public release require explicit human approval before execution.

### Internal specialist agents

| Agent | Mandate | Output |
|---|---|---|
| Product Owner | Priorities, user journeys, acceptance criteria | Product backlog and release decisions |
| Pedagogy Lead | AEFE alignment, competency maps, lesson quality | Curriculum and pedagogy review |
| AI Tutor Lead | Prompting, grounding, age-appropriate tutoring, evaluation | Tutor quality suite |
| Frontend Lead | UX, responsive design, accessibility, performance | UI improvements and visual QA |
| Backend Lead | API contracts, data model, reliability | Technical changes and API review |
| Security & Privacy Lead | AuthZ, data minimisation, secrets, child safety | Threat model and release blockers |
| QA & Release Lead | Build, lint, regression, smoke and release checks | Evidence-based release report |
| Growth & Monetisation Lead | Pricing, onboarding, conversion, payment readiness | Commercial experiments and metrics |

### External team interface

External contributors receive bounded issues with: context, exact scope, files allowed to change, acceptance criteria, test commands, prohibited actions and required evidence. Work is integrated through reviewable branches/pull requests. No contributor receives production secrets or unrestricted student data.

## 5. Prioritised delivery roadmap

### P0 — Establish a safe, reproducible baseline
- Confirm clean install and production build.
- Run TypeScript lint and resolve current errors.
- Add automated tests for critical flows.
- Map all server routes to authentication and role-based authorization.
- Review Firebase identity synchronisation, session handling, rate limiting and error handling.
- Audit payment webhook signature verification, idempotency, amount/currency validation and provider state transitions.
- Verify no secrets or personal data are committed.
- Document backup/restore and database migration procedures.

### P1 — Student experience (SAVIA Kids and Campus)
- Validate onboarding by role and grade.
- Make the learning path obvious: diagnostic → lesson → guided practice → independent exercise → feedback → spaced revision.
- Ensure age-appropriate language and interaction for CP–CM2.
- Ensure Campus supports collège and lycée progression and exam preparation.
- Add clear empty, loading, error and offline states.
- Validate RTL Arabic rendering and language consistency.

### P2 — Adaptive learning and AI tutor
- Build a competency-level learner model from demonstrated evidence, not assumptions.
- Detect recurring misconceptions and recommend targeted remediation.
- Require tutor responses to explain reasoning and ask a comprehension check.
- Add guardrails for age-appropriate content, uncertainty, hallucinations and prompt injection.
- Create evaluation sets by grade, subject, skill and language.
- Measure learning outcomes, tutor helpfulness, latency and cost.

### P3 — Parent and teacher value
- Parent view: progress, effort, strengths, gaps and suggested support.
- Teacher view: class overview, competency gaps, assignment creation and intervention groups.
- Apply least-privilege access so each parent/teacher sees only authorised learners.
- Keep dashboards explainable and avoid unsupported rankings.

### P4 — Commercial and international readiness
- Validate Tunisia-first payment flows and receipts before activating providers in production.
- Confirm pricing, cancellation, refunds and subscription lifecycle.
- Prepare international currency/tax/localisation rules separately from Tunisia defaults.
- Establish support, incident response and service-level metrics.

## 6. Definition of done

A change is complete only when:
- Its user problem and acceptance criteria are documented.
- It is implemented in a focused branch or reviewed commit.
- TypeScript lint and production build pass.
- Relevant automated/manual regression checks pass.
- Authorization and privacy implications are reviewed.
- Mobile and desktop behaviour are checked where UI is affected.
- No secrets or real student data are introduced.
- Deployment impact and rollback path are documented.

## 7. Release gates

The following always require owner approval: production deployment; production database migrations or destructive data operations; changes to authentication/roles; payment activation or live financial transactions; changes that expose, export or delete student/parent data; new third-party processors; public launch or material pricing changes.

## 8. Immediate execution queue

1. Complete a code-level audit of LandingPage, App routing, tutor service, role dashboards and server authorization.
2. Run lint/build and capture exact failures or passing evidence.
3. Produce a route/role/permission matrix.
4. Produce a data-flow and secrets inventory (names and locations only; never values).
5. Convert P0 findings into small, independently reviewable issues.
6. Only then implement low-risk fixes; preserve existing user journeys.

## 9. Current limitations of this audit

This baseline was derived from repository structure, package metadata, application entry point and the latest commit metadata. It is not a completed penetration test, full code review, live deployment verification or proof that every listed feature is production-ready. Those checks remain in the execution queue.
