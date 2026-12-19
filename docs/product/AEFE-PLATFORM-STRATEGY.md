# SAVIA — Product strategy for the French international education network

**Product ambition:** build a world-class learning and teaching platform for pupils, families and educators in French international schools, with a first operational focus on Tunisia and a scalable model for the wider network.

## 1. The curriculum model must be accurate

AEFE is an agency and a network actor; it is not a separate school curriculum. French schools abroad that are homologated by the French ministries teach in accordance with the principles, programmes and pedagogical organisation applicable in French public education. Homologation is awarded by cycle, is renewable every five years, and is distinct from an institution's management status (directly managed, conventioned or partner).

SAVIA must therefore describe itself as **aligned with the French national curriculum used in homologated French schools abroad**, not as an officially certified AEFE platform. It must not imply endorsement, accreditation or partnership without a written basis.

Official reference points:
- Ministry overview of French schools abroad and homologation: https://www.education.gouv.fr/les-etablissements-d-enseignement-francais-l-etranger-8312
- Eduscol homologation principles and procedure: https://eduscol.education.gouv.fr/5127/l-homologation-principes-et-procedure
- Education Code, Articles R.451-2 et seq.: https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006071191/LEGISCTA000051840892/
- Official school programmes and cycles: https://www.education.gouv.fr/programmes-scolaires-41483
- Common core of knowledge, skills and culture: https://www.education.gouv.fr/le-socle-commun-de-connaissances-de-competences-et-de-culture-12512

## 2. Curriculum architecture

### Cycles and grade progression

| Cycle | Grades | Core product requirement |
|---|---|---|
| Cycle 1 | PS, MS, GS | Oral language, early numeracy, motor skills, discovery, play-based learning |
| Cycle 2 | CP, CE1, CE2 | Foundational literacy, writing, mathematics, structured practice |
| Cycle 3 | CM1, CM2, 6e | Primary-to-collège continuity, consolidation and transfer |
| Cycle 4 | 5e, 4e, 3e | Deeper disciplinary learning, autonomy, DNB preparation |
| Lycée | Seconde, Première, Terminale | General/technological pathways, specialities, Bac preparation and orientation |

The product's competency graph must link grade-level learning objectives to cycle-end expectations and, for compulsory schooling, the five domains of the common core. The first domain (languages for thinking and communicating) must preserve its distinct language, mathematical/scientific/digital, artistic and bodily expression components.

### Versioned curriculum registry

Every official programme reference must be stored as a versioned object with:
- issuing authority, official title, URL, Bulletin officiel / legal reference and source date;
- publication date, effective school year, grades/cycles and disciplines covered;
- previous version, supersession date and change summary;
- learning objectives, knowledge, skills, prerequisites and end-of-year/end-of-cycle expectations;
- human reviewer, validation date and confidence/provenance status.

Do not overwrite old programme versions. A pupil's learning history must remain interpretable against the programme version applicable at the time.

### 2026–2028 change management

The Ministry's June 2026 order for science and technology programmes in cycles 2 and 3 applies from the 2026–2027 school year to CP and CM1, then from 2027–2028 to CE1, CE2, CM2 and 6e. The content platform must support staggered effective dates by grade rather than a single global "latest curriculum" flag.

Source: Bulletin officiel n°24, 11 June 2026, order MENE2611650A: https://www.education.gouv.fr/bo/2026/Hebdo24/MENE2611650A

The official Ministry programme portal must be monitored for later updates. The collège programme page also identifies 2026 changes affecting 5e in French, mathematics and modern languages: https://www.education.gouv.fr/les-programmes-du-college-470408

## 3. Learning experience

### Student experience
- Personal learning path with a clear daily objective and short sessions.
- Initial diagnostic that distinguishes "not yet assessed" from "not mastered".
- Competency map, prerequisites and transparent progress.
- Explanations in multiple representations: text, worked examples, audio, diagrams and guided practice.
- Retrieval practice, spaced repetition and adaptive difficulty.
- Error diagnosis that teaches the underlying concept rather than simply revealing the answer.
- Accessible, age-appropriate interface with low-bandwidth and mobile-first support.
- Exam preparation that reproduces the skills and formats of DNB and Baccalauréat without claiming to replace school teaching.

### Parent experience
- Understandable progress summaries linked to competencies, not opaque scores alone.
- Clear separation between assessed, practised and not-yet-assessed competencies.
- Consent controls and visibility into AI use and data sharing.
- Practical support recommendations without medical, psychological or high-stakes profiling.

### Teacher experience
- Class and learner overview with role-based access.
- Lesson and assessment authoring, differentiated assignments and rubrics.
- Evidence-backed insight into misconceptions and learning gaps.
- Human control over grading, publication and learner interventions.
- Exportable reports and reusable teaching resources.

## 4. AI agent operating model

The background fleet should evolve into specialist teams with explicit scopes and service-level objectives:

| Agent | Mission | Autonomy |
|---|---|---|
| PEDAGO_QUALITY | Quality and age-fit review of published lessons | Findings only |
| CURRICULUM_DATA | Coverage and version-drift monitoring | Aggregate snapshots |\n| OFFICIAL_SOURCE_WATCH | Watch allowlisted Ministry/Eduscol sources for changes to programmes and homologation guidance | Change alerts; human verification required |
| MATHS / FRENCH / ARABIC / ENGLISH / SCIENCE | Subject-specific content QA | Draft recommendations |
| ASSESSMENT | Exercise validity, distractors and rubric consistency | Draft recommendations |
| ACCESSIBILITY | Readability, inclusive design and accessibility review | Findings only |
| CHILD_SAFETY | Safety regression and age-appropriateness checks | Alert and block unsafe outputs |
| LEARNING_SCIENCE | Retrieval practice, spacing and cognitive-load review | Recommendations |
| PLATFORM_SRE | Queue, uptime, error and cost monitoring | Alert and bounded retry |
| RELEASE_GUARD | Regression evidence and release checklist | No production deploy |

Every agent must have an owner, scope, allowed data, allowed tools, maximum model budget, retry policy, evaluation suite and human escalation rule. Agent outputs must include evidence, uncertainty and provenance. No single model output can certify curriculum compliance, grade a high-stakes assessment or trigger a sensitive production change.

## 5. Product quality standards

- **Pedagogical validity:** every exercise maps to a competency, objective, difficulty and correction rationale.
- **Assessment integrity:** answers, explanations and distractors are independently checked; avoid ambiguous questions and answer leakage.
- **Accessibility:** keyboard navigation, screen-reader semantics, readable typography, contrast and reduced cognitive load.
- **Multilingual quality:** French is the primary instructional language where the French curriculum requires it; Arabic and English pathways are designed deliberately, not produced by literal translation.
- **Data protection:** data minimisation, age-aware defaults, parental consent where required, access logs, deletion/export workflows and strict tenant isolation.
- **Reliability:** offline-friendly content cache, autosave, retry-safe APIs, monitoring and backup/restore tests.
- **Transparency:** clearly label AI-generated content, human-reviewed content and official-source references.

## 6. Execution roadmap

### P0 — Trust and foundations
1. Complete account, role, parent-child and teacher-class ownership controls.
2. Validate parental consent and privacy defaults; inspect existing consent records.
3. Complete child-safety, tutor and generated-resource red-team tests.
4. Validate payment lifecycle and provider webhooks before paid plans are enabled.
5. Establish database migration discipline, backups, restore tests and observability.
6. Deploy the private worker only after migration, secret, IAM and staging checks.

### P1 — Curriculum excellence
1. Inventory every existing lesson and exercise by grade, subject and cycle.
2. Import official programme references with source provenance and effective dates.
3. Build the competency/prerequisite graph and map current SAVIA content to it.
4. Identify missing, duplicated, stale and weakly assessed content.
5. Establish a human editorial workflow with pedagogical reviewers.

### P2 — Learning intelligence
1. Build diagnostic assessments and mastery estimation with uncertainty.
2. Improve spaced repetition and misconception-specific remediation.
3. Add teacher assignment, rubric and feedback workflows.
4. Create family reports based on evidence and consent.
5. Build DNB and Bac preparation tracks with exam-format validation.

### P3 — International scale
1. Multi-school tenancy and school-specific calendars/time zones.
2. French, Arabic and English product localisation.
3. Standards-based interoperability and export.
4. Institution-level analytics with privacy thresholds.
5. Reliability and accessibility certification against a published test suite.

## 7. North-star metrics

- Competency mastery gain, measured with pre/post evidence.
- Learning retention after 7 and 30 days.
- Percentage of exercises with validated answer keys and explanations.
- Coverage of official learning objectives by grade and subject.
- Teacher time saved per class, measured rather than assumed.
- Parent comprehension of progress reports.
- Accessibility defects per release.
- Child-safety incidents and unsafe-output escape rate.
- Service availability, latency, recovery time and AI cost per active learner.

Do not optimise for time-on-platform or raw AI message volume. Optimise for durable learning, teacher usefulness, trust and safety.
