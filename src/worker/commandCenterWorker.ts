import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import express from 'express';
import { sql } from 'drizzle-orm';
import { GoogleGenAI } from '@google/genai';
import { db } from '../db/index.ts';
import { detectMinorSafetyIssue } from '../db/tutorService.ts';
import {
  claimNextCommandCenterJob,
  completeCommandCenterJob,
  failCommandCenterJob,
  getPublishedCurriculumContext,
  heartbeatCommandCenterWorker,
  markCommandCenterWorkerStopped,
  recordCommandCenterEvent,
  renewCommandCenterJobLease,
} from '../db/commandCenterService.ts';
import { logAiUsage } from '../db/commercialService.ts';
import {
  COMMAND_CENTER_AGENTS,
  runCommandCenterAgent,
  runCommandCenterTeam,
} from '../ai/command-center/agentRuntime.ts';

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
  throw new Error('GEMINI_API_KEY is required by the SAVIA Command Center worker.');
}

const workerId = (process.env.SAVIA_WORKER_ID || `savia-worker-${randomUUID()}`).slice(0, 120);
const pollMs = Math.min(Math.max(Number(process.env.SAVIA_WORKER_POLL_MS) || 2500, 500), 30000);
const leaseSeconds = Math.min(Math.max(Number(process.env.SAVIA_WORKER_LEASE_SECONDS) || 900, 120), 3600);
const port = Number(process.env.PORT) || 8080;
const ai = new GoogleGenAI({ apiKey });
const workerVersion = (process.env.K_REVISION || process.env.GIT_COMMIT || 'local').slice(0, 40);
let stopping = false;
let ready = true;

const health = express();
health.get('/healthz', (_req, res) => res.json({ ok: true, service: 'savia-command-center-worker' }));
health.get('/readyz', async (_req, res) => {
  if (!ready || stopping) {
    res.status(503).json({ ready: false });
    return;
  }
  try {
    await db.execute(sql`SELECT 1`);
    res.json({ ready: true, workerId });
  } catch {
    res.status(503).json({ ready: false, dependency: 'cloud-sql' });
  }
});
const httpServer = health.listen(port, '0.0.0.0');

process.on('SIGTERM', () => { stopping = true; ready = false; });
process.on('SIGINT', () => { stopping = true; ready = false; });

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sanitizeWorkerError(error: unknown): string {
  const message = error instanceof Error ? error.message : 'Unknown worker failure';
  return message
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_API_KEY]')
    .replace(/(password|secret|token|authorization)\s*[:=]\s*[^\s,;]+/gi, '$1=[REDACTED]')
    .replace(/[\r\n\t]+/g, ' ')
    .slice(0, 300);
}

function assertSafeAgentOutput(result: {
  summary: string;
  deliverable: string;
  assumptions: string[];
  risks: string[];
  nextActions: string[];
}) {
  const output = [result.summary, result.deliverable, ...result.assumptions, ...result.risks, ...result.nextActions].join(' ');
  if (detectMinorSafetyIssue(output)) {
    throw new Error('Agent output rejected by shared SAVIA child-safety filter.');
  }
}

async function executeJob(job: NonNullable<Awaited<ReturnType<typeof claimNextCommandCenterJob>>>) {
  if (!job) return;
  let leaseLost = false;
  const heartbeat = setInterval(() => {
    void renewCommandCenterJobLease(job.id, job.leaseToken!, leaseSeconds)
      .then((renewed) => { if (!renewed) leaseLost = true; })
      .catch(() => { leaseLost = true; });
  }, Math.max(10000, Math.floor((leaseSeconds * 1000) / 3)));

  try {
  const profile = COMMAND_CENTER_AGENTS[job.agentId];
  if (!profile || (profile.id !== 'commander' && profile.team !== job.team)) {
    throw new Error('Queued job references an unknown or unauthorized agent.');
  }

  let curriculumContext = '';
  if (job.team === 'INTELLIGENCE') {
    const catalog = await getPublishedCurriculumContext(job.gradeCode, job.subjectCode);
    curriculumContext = JSON.stringify(catalog).slice(0, 10000);
  }

  const mission = {
    title: job.title,
    description: job.description,
    gradeCode: job.gradeCode,
    subjectCode: job.subjectCode,
    curriculumContext,
  };

  const result = profile.id === 'commander'
    ? await runCommandCenterTeam(ai, job.team as 'BUILD' | 'INTELLIGENCE', mission)
    : await runCommandCenterAgent(ai, profile, mission);

  assertSafeAgentOutput(result);
  if (leaseLost) throw new Error('Worker lease renewal failed; result will not be committed by a stale worker.');

  const completed = await completeCommandCenterJob(job.id, job.leaseToken!, {
    summary: result.summary,
    deliverable: result.deliverable,
    assumptions: result.assumptions,
    risks: result.risks,
    nextActions: result.nextActions,
    usage: result.usage ?? null,
    workerId,
  });

  if (!completed) {
    throw new Error('Worker lease was lost before the result could be committed.');
  }

  try {
    await recordCommandCenterEvent({
      actorUserId: job.requestedByUserId,
      action: 'mission.completed',
      targetId: job.missionId,
      details: {
        agentId: job.agentId,
        result,
        executionMode: 'durable-worker',
        toolsEnabled: false,
      },
    });
  } catch (error) {
    console.error(JSON.stringify({ event: 'worker.completion_event_failed', jobId: job.id, error: error instanceof Error ? error.message.slice(0, 200) : 'unknown' }));
  }

  try {
    await logAiUsage({
      userId: job.requestedByUserId,
      endpoint: 'command_center',
      modelName: 'gemini-4-hydrogen',
      inputLengthChars: result.usage?.inputChars ?? job.title.length + job.description.length,
      outputLengthChars: result.usage?.outputChars ?? result.summary.length + result.deliverable.length,
    });
  } catch (error) {
    console.error(JSON.stringify({ event: 'worker.usage_log_failed', jobId: job.id, error: error instanceof Error ? error.message.slice(0, 200) : 'unknown' }));
  }
  } finally {
    clearInterval(heartbeat);
  }
}
async function runWorkerLoop() {
  await heartbeatCommandCenterWorker(workerId, workerVersion);
  const heartbeatTimer = setInterval(() => {
    void heartbeatCommandCenterWorker(workerId, workerVersion)
      .catch((error) => console.error(JSON.stringify({ event: 'worker.heartbeat_failed', workerId, error: sanitizeWorkerError(error) })));
  }, 30000);
  console.info(JSON.stringify({ event: 'worker.started', workerId, pollMs, leaseSeconds }));
  while (!stopping) {
    let job: Awaited<ReturnType<typeof claimNextCommandCenterJob>> = null;
    try {
      job = await claimNextCommandCenterJob(workerId, leaseSeconds);
      if (!job) {
        await sleep(pollMs);
        continue;
      }

      console.info(JSON.stringify({ event: 'job.claimed', workerId, jobId: job.id, missionId: job.missionId, attempt: job.attempts }));
      try {
        await recordCommandCenterEvent({
          actorUserId: job.requestedByUserId,
          action: 'mission.started',
          targetId: job.missionId,
          details: { agentId: job.agentId, executionMode: 'durable-worker', jobId: job.id },
        });
        await executeJob(job);
        console.info(JSON.stringify({ event: 'job.completed', workerId, jobId: job.id }));
      } catch (error: unknown) {
        const message = sanitizeWorkerError(error);
        const delay = Math.min(300, 10 * 2 ** Math.max(0, job.attempts - 1));
        const outcome = await failCommandCenterJob(job.id, job.leaseToken!, message, delay);
        if (outcome === 'dead_letter') {
          await recordCommandCenterEvent({
            actorUserId: job.requestedByUserId,
            action: 'mission.failed',
            targetId: job.missionId,
            details: { agentId: job.agentId, executionMode: 'durable-worker', jobId: job.id, error: 'Worker exhausted bounded retries.' },
          });
        }
        console.error(JSON.stringify({ event: 'job.failed', workerId, jobId: job.id, outcome, error: message.slice(0, 300) }));
      }
    } catch (error: unknown) {
      const message = sanitizeWorkerError(error);
      console.error(JSON.stringify({ event: 'worker.loop_error', workerId, error: message.slice(0, 300) }));
      await sleep(Math.min(pollMs * 4, 15000));
    }
  }

  ready = false;
  clearInterval(heartbeatTimer);
  try {
    await markCommandCenterWorkerStopped(workerId);
  } catch (error) {
    console.error(JSON.stringify({ event: 'worker.stop_heartbeat_failed', workerId, error: sanitizeWorkerError(error) }));
  }
  await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  console.info(JSON.stringify({ event: 'worker.stopped', workerId }));
}

await runWorkerLoop();
