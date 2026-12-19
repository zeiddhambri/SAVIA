# SAVIA — Gameplay & motivation design

## Product promise

SAVIA should feel like an adventure game whose world opens through learning. The student is not asked to spend more time in an app; the student is invited to solve a meaningful learning quest, see progress immediately, and understand what they can do next.

**North-star metric:** demonstrated competency growth per active learner, not minutes watched, clicks, streak length, or raw time-on-platform.

## The core loop

1. **Discover** — enter a subject world with a clear story, visual identity, and a small next quest.
2. **Learn** — receive a short explanation, worked example, and accessible interactive activity.
3. **Try** — answer, manipulate, explain, or create; the system adapts support to the learner.
4. **Understand** — receive immediate, specific feedback. An error becomes a hint and a retry path, never a public failure.
5. **Earn** — receive SAVIA Stars for meaningful effort, successful practice, mastery, revision, and constructive perseverance.
6. **Unlock** — earn badges, cosmetic companion items, map landmarks, story chapters, and new challenges.
7. **Reflect** — see the competency improved and a recommended next quest.

Every reward should explain the learning behavior it celebrates.

## Game world

- **Monde des mots:** reading, writing, vocabulary, languages.
- **Royaume des nombres:** arithmetic, geometry, reasoning, problem solving.
- **Planète découverte:** science, nature, technology, observation.
- **Village des idées:** history, geography, citizenship, arts and culture.
- **Atelier créatif:** creation, expression and interdisciplinary projects.

The world map must eventually route each territory to its own curriculum-aligned lesson pool. Until that routing is implemented, the student dashboard labels the map as an overview and does not pretend each tile opens a distinct world.

## Reward economy

Existing SAVIA backend mechanics include a star ledger, daily missions, badges, regularity, and cosmetic unlocks. The student UI must read the authenticated gamification dashboard/ledger as the source of truth; never calculate or invent a reward in the browser.

Reward principles:
- Reward mastery and improvement more than speed.
- Reward a thoughtful retry and revision, not repeated guessing.
- Award points idempotently from the server; one learning event must never pay twice.
- Keep cosmetics optional and non-pay-to-win. No academic advantage can be bought.
- Avoid random loot boxes, paid streak repairs, manipulative countdowns, and public shame.
- Never take earned stars away.
- A missed day must not erase learning or punish a learner. Streaks are encouragement, not a gate to content.
- Give students a meaningful next step even when they have zero points or no completed lessons.

## Age-adaptive experience

| Stage | Experience | Reward language |
|---|---|---|
| CP–CE2 | Mascot-led exploration, short quests, visual manipulatives, audio and parent-supported milestones | Stars, stickers, discoveries, companion customisation |
| CM1–6e | Map progression, missions, collection sets, cooperative class goals | Quests, collections, explorer badges |
| 5e–3e | More autonomy, challenge paths, mastery milestones, Brevet preparation | XP, skill trees, challenge badges |
| Lycée | Clean Campus interface, exam missions, personal mastery analytics, long-term goals | Mastery levels, academic milestones, project achievements |

The game layer becomes more sophisticated and less childish with age; the underlying reward logic remains respectful and curriculum-led.

## Healthy motivation and accessibility

- No public ranking by grades, speed, or total screen time.
- No penalty for a missed day; no endless-scroll reward loop.
- Session lengths and breaks should be visible and age-appropriate.
- Respect reduced-motion preferences; never rely on color alone for feedback.
- Offer keyboard access, readable contrast, captions/transcripts, and alternative input methods.
- Parents see learning progress, strengths, and support recommendations — not a pressure dashboard.
- Teachers can create cooperative class goals without exposing individual weaknesses.

## Product roadmap

### P0 — Investor demonstration
- Game-first student dashboard with next quest, progress HUD, weekly learning goal, and world map.
- Real student stars and regularity read from the authenticated gamification endpoint.
- One end-to-end quest that starts, teaches, assesses, records progress, and awards the server-confirmed reward.
- A visible badge unlock and a cosmetic reward using real persisted state.
- Demo walkthrough with fictitious learner accounts only.

### P1 — Retention through learning
- Distinct lesson routes and curriculum pools for each world.
- Adaptive daily missions based on mastery gaps and spaced revision.
- Companion evolution and collectible sets tied to demonstrated competencies.
- Parent/teacher views of progress and positive reinforcement prompts.

### P2 — Differentiated learning game
- Age-adaptive UX for primary, collège, and lycée.
- Cooperative classroom events and team quests, without public individual leaderboards.
- Personalized story arcs generated from approved curriculum content.
- Analytics for competency growth, challenge completion, healthy session patterns, and cost per successful AI-assisted learning session.

## Investor proof

Demonstrate the complete loop live, then measure:
- quest start-to-completion rate;
- competency mastery gain (pre/post);
- voluntary return to a spaced-revision quest;
- proportion of learners who recover after an incorrect answer;
- weekly active learners and session quality, not raw time;
- teacher and parent usefulness ratings;
- cost and latency per successful AI interaction.

Do not claim learning impact from points, badges, clicks, or time-on-platform alone.
