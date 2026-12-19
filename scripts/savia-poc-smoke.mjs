#!/usr/bin/env node
/** SAVIA investor-demo preflight. Default checks public API and AI configuration. --live-ai makes real Gemini calls. */
const args = process.argv.slice(2);
const baseArg = args.find((arg) => arg.startsWith('--url='));
const baseUrl = (baseArg ? baseArg.slice(6) : process.env.SAVIA_URL || 'http://localhost:3000').replace(/\/$/, '');
const liveAi = args.includes('--live-ai');
const timeoutMs = Number(process.env.SAVIA_SMOKE_TIMEOUT_MS || 15000);
const results = [];
async function check(name, path, validate) {
  try {
    const response = await fetch(new URL(path, baseUrl), { signal: AbortSignal.timeout(timeoutMs) });
    const body = await response.json().catch(() => null);
    const valid = response.ok && (!validate || validate(body));
    results.push({ name, ok: Boolean(valid), detail: valid ? 'HTTP ' + response.status : 'HTTP ' + response.status + ': ' + JSON.stringify(body).slice(0, 260) });
    return { response, body, ok: Boolean(valid) };
  } catch (error) {
    results.push({ name, ok: false, detail: error instanceof Error ? error.message : String(error) });
    return { ok: false, body: null };
  }
}
console.log('SAVIA POC preflight — ' + baseUrl);
await check('API health', '/api/health', (body) => body && body.ok === true);
await check('AEFE curriculum catalogue (CP / français)', '/api/pedagogy/catalog?gradeCode=CP&subjectCode=francais', (body) => Array.isArray(body?.referentials) && Array.isArray(body?.lessons) && body.lessons.length > 0);
await check('Gamification public preview', '/api/gamification/dashboard?gradeCode=CP', (body) => Array.isArray(body?.worlds) && body.worlds.length > 0);
const ai = await check('Gemini key configured', '/api/ai/status', (body) => body && body.configured === true);
if (liveAi && !ai.ok) results.push({ name: 'Live AI calls', ok: false, detail: 'Skipped: GEMINI_API_KEY is not configured.' });
if (liveAi && ai.ok) {
  try {
    const response = await fetch(new URL('/api/ai/tutor', baseUrl), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: 'Explique en deux phrases pourquoi 3 × 4 = 12, avec un exemple adapté au CP.', mode: 'expliquer', gradeCode: 'CP', cycle: 'primaire', subjectName: 'Mathématiques', chapterTitle: 'Multiplication', chapterSummary: 'Première approche de la multiplication comme addition répétée.' }), signal: AbortSignal.timeout(45000) });
    const body = await response.json().catch(() => null);
    const ok = response.ok && body && !body.error;
    results.push({ name: 'Live AI tutor response', ok: Boolean(ok), detail: ok ? 'HTTP ' + response.status + '; response received' : 'HTTP ' + response.status + ': ' + JSON.stringify(body).slice(0, 260) });
  } catch (error) { results.push({ name: 'Live AI tutor response', ok: false, detail: error instanceof Error ? error.message : String(error) }); }
  try {
    const response = await fetch(new URL('/api/ai/generate-resource', baseUrl), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ gradeCode: 'CP', subjectCode: 'francais', resourceType: 'fiche', textContent: 'Les voyelles sont a, e, i, o, u et parfois y. Elles permettent de former les syllabes avec les consonnes.' }), signal: AbortSignal.timeout(60000) });
    const body = await response.json().catch(() => null);
    const ok = response.ok && body && typeof body.resource?.title === 'string';
    results.push({ name: 'Live resource generation', ok: Boolean(ok), detail: ok ? 'HTTP ' + response.status + '; ' + body.resource.title : 'HTTP ' + response.status + ': ' + JSON.stringify(body).slice(0, 260) });
  } catch (error) { results.push({ name: 'Live resource generation', ok: false, detail: error instanceof Error ? error.message : String(error) }); }
}
console.log('');
for (const result of results) console.log((result.ok ? 'PASS  ' : 'FAIL  ') + result.name + ' — ' + result.detail);
const failed = results.filter((result) => !result.ok);
console.log('\nRésultat : ' + (results.length - failed.length) + '/' + results.length + ' contrôles réussis.');
if (failed.length) process.exitCode = 1; else console.log('SAVIA est prête pour la démonstration selon les contrôles exécutés.');
