# SAVIA — Investor Demonstration Runbook

> Purpose: present SAVIA as an AEFE-oriented EdTech product concept through a short, coherent, live product journey. This document distinguishes implemented capabilities from environment-dependent capabilities; it is not a production-readiness or compliance certification.

## Investor narrative

SAVIA is a continuous learning environment for French-curriculum learners, from primary school through lycée. It combines:
- curriculum navigation and structured learning paths;
- an age- and grade-aware AI tutor with multiple pedagogical modes;
- AI-assisted revision-resource generation from text, images and PDFs;
- gamified learning journeys for younger learners;
- student, parent, teacher and administrator workspaces;
- a pedagogical content studio for managing referentials, domains, lessons and exercises.

The product proposition is not “a chatbot for homework”. It is a learning platform that connects curriculum, practice, feedback, progression and family/school visibility.

## Recommended 7-minute live demonstration

### 1. Start with the learner experience (60 seconds)
- Open the SAVIA landing page.
- Explain the three learning universes: primary, collège and lycée.
- Show the progression from CP to Terminale and the distinction between SAVIA Kids and SAVIA Campus.

### 2. Show curriculum structure (90 seconds)
- Open the curriculum browser.
- Select a grade and subject.
- Show the AEFE-oriented curriculum tree, lesson catalogue, learning objectives and available exercises.
- Explain that curriculum alignment and official homologation are separate claims: only use the wording supported by the actual source and referential metadata.

### 3. Demonstrate the AI tutor (120 seconds)
- Open the tutor from a specific grade/lesson context.
- Demonstrate the modes: explain, train, mistakes, hints, revision and teacher.
- Ask one age-appropriate question and show a guided explanation, not just a final answer.
- If the AI status is in demo/unconfigured mode, do not present the tutor as live AI. Configure the server-side Gemini credential before the meeting; never place API keys in the browser or presentation material.

### 4. Demonstrate resource generation (60 seconds)
- Submit a short sample course extract or a prepared non-personal PDF.
- Generate a revision sheet, quiz or flashcards.
- Explain the workflow: learner material → structured resource → review → saved learner resource (when authenticated).
- If Gemini is not configured, label this as an environment dependency rather than implying a live generation.

### 5. Show motivation and progress (60 seconds)
- Open the primary learner universe.
- Show worlds, missions, badges, stars and progression.
- Connect gamification to learning activities and mastery, not engagement for its own sake.

### 6. Show the parent/teacher/administrator proposition (90 seconds)
- Use dedicated demo accounts and fictitious learner data.
- Show parent progress summaries and teacher-facing views.
- Show the pedagogical studio: referentials, domains, lessons, exercises and publication workflow.
- Explain how content operations can scale across grades and subjects.

## Demo environment checklist

- Use a dedicated demo deployment and fictitious accounts/data.
- Confirm the application opens on the target device and browser.
- Confirm Firebase authentication and the required demo roles.
- Confirm the server has a working `GEMINI_API_KEY`; verify `/api/ai/status` reports `configured: true`.
- Run one live tutor prompt and one resource-generation request before the meeting.
- Prepare one known-good PDF and one short text excerpt.
- Ensure the demo account has the correct role for the parent, teacher and admin views.
- Avoid using real student records, real payment credentials or production financial data.
- Keep a short screen recording as a fallback, clearly identified as a recording.

## Current implementation signals (source-level review)

The repository currently contains:
- React + TypeScript + Vite frontend and Express backend;
- Firebase authentication and PostgreSQL/Drizzle persistence;
- curriculum catalogues and an AEFE curriculum tree;
- the AI tutor interface and server endpoint;
- the AI resource-generation interface and server endpoint;
- gamification worlds, missions, badges and cosmetics;
- parent/teacher dashboards and a pedagogical administration studio;
- a GitHub Actions workflow for TypeScript checking and production build.

## Known dependencies and honest caveats

- AI features require a valid server-side Gemini credential. A visible tutor interface does not prove that live AI is configured.
- Role-specific views require accounts with the corresponding roles and seeded demo data.
- A successful source commit or CI run does not prove that the deployed Cloud Run service is current.
- The repository's agent playbooks describe intended specialist workflows; they do not prove that autonomous background agents are continuously running.
- This POC runbook is not a security audit, legal compliance opinion, AEFE endorsement, or production-readiness certification.

## Investor-facing proof points to collect

Before presenting traction or performance claims, collect actual measurements:
- number of complete and review-ready lessons by grade/subject;
- tutor response latency and successful request rate;
- resource-generation success rate;
- learner task completion and mastery progression in a controlled pilot;
- parent/teacher weekly active usage;
- cost per active learner and cost per AI-assisted session;
- pilot school feedback and willingness to pay.

Do not invent adoption, learning-outcome, partnership, revenue or compliance metrics. Label prototype metrics separately from pilot-validated results.

## Immediate build priorities for the POC

1. Make the first learner journey seamless from landing page to lesson to tutor to progress.
2. Ensure Gemini-backed tutor and resource generation work reliably in the demo environment.
3. Seed a coherent, fictitious demo account set for learner, parent, teacher and administrator roles.
4. Ensure the admin studio contains a polished sample curriculum and a complete lesson/exercise.
5. Add lightweight analytics for demo activity, tutor latency and AI usage cost.
6. Prepare a concise investor deck and a two-minute recorded product walkthrough.

