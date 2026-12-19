import React, { useEffect, useMemo, useState } from 'react';
import { authFetch } from '../lib/firebase.ts';
import {
  Activity, Bot, CheckCircle2, Clock3, Code2, GraduationCap, LockKeyhole,
  PauseCircle, ShieldCheck, Sparkles, Users, Workflow, ArrowRight,
} from 'lucide-react';

type Tab = 'overview' | 'agents' | 'missions' | 'approvals' | 'activity';


type CommandEvent = { id: number; actorUserId: number | null; action: string; targetType: string; targetId: string; details: string; createdAt: string };
type FleetTask = {
  id: number;
  taskType: string;
  status: string;
  attempts: number;
  maxAttempts: number;
  lastError: string | null;
  resultJson: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
};
type FleetPayload = {
  queue: { generatedAt: string; counts: Record<string, number> };
  recentTasks: FleetTask[];
  workerHeartbeat: { lastSeenAt: string; isFresh: boolean } | null;
};

function eventDetails(event: CommandEvent): Record<string, unknown> {
  try { return JSON.parse(event.details) as Record<string, unknown>; } catch { return {}; }
}

const agents = [
  { id: 'commander', name: 'COMMANDER', team: 'BUILD', role: 'Orchestration et répartition des missions', level: 'L2', icon: Workflow },
  { id: 'architect', name: 'ARCHITECT', team: 'BUILD', role: 'Architecture et décisions techniques', level: 'L2', icon: Code2 },
  { id: 'developer', name: 'DEVELOPER', team: 'BUILD', role: 'Préparation de changements dans une branche', level: 'L2', icon: Code2 },
  { id: 'creative', name: 'CREATIVE', team: 'BUILD', role: 'UX, identité visuelle et contenus', level: 'L1', icon: Sparkles },
  { id: 'quality', name: 'QUALITY', team: 'BUILD', role: 'Tests, revue et contrôle qualité', level: 'L1', icon: ShieldCheck },
  { id: 'strategist', name: 'STRATEGIST', team: 'BUILD', role: 'Analyse produit et priorisation', level: 'L1', icon: Activity },
  { id: 'frontend', name: 'FRONTEND', team: 'BUILD', role: 'Interfaces React, accessibilité et performance web', level: 'L2', icon: Code2 },
  { id: 'backend', name: 'BACKEND', team: 'BUILD', role: 'API Express, services métier et intégrations', level: 'L2', icon: Code2 },
  { id: 'data', name: 'DATA', team: 'BUILD', role: 'Modèle de données, qualité et analytics', level: 'L2', icon: Activity },
  { id: 'security', name: 'SECURITY', team: 'BUILD', role: 'Threat modeling, contrôle d’accès et protection des mineurs', level: 'L1', icon: ShieldCheck },
  { id: 'devops', name: 'DEVOPS', team: 'BUILD', role: 'CI/CD, observabilité et fiabilité des environnements', level: 'L2', icon: Workflow },
  { id: 'research', name: 'RESEARCH', team: 'BUILD', role: 'Veille EdTech, benchmark et preuves d’efficacité', level: 'L1', icon: Activity },
  { id: 'tutor', name: 'TUTOR', team: 'INTELLIGENCE', role: 'Accompagnement pédagogique des élèves', level: 'L1', icon: GraduationCap },
  { id: 'pedago', name: 'PEDAGO', team: 'INTELLIGENCE', role: 'Alignement aux programmes et progressions', level: 'L1', icon: GraduationCap },
  { id: 'math', name: 'MATH', team: 'INTELLIGENCE', role: 'Explications et exercices de mathématiques', level: 'L1', icon: Bot },
  { id: 'lang', name: 'LANG', team: 'INTELLIGENCE', role: 'Langues et expression écrite', level: 'L1', icon: Bot },
  { id: 'exam', name: 'EXAM', team: 'INTELLIGENCE', role: 'Préparation aux évaluations et examens', level: 'L1', icon: Bot },
  { id: 'parent', name: 'PARENT', team: 'INTELLIGENCE', role: 'Synthèses destinées aux familles', level: 'L1', icon: Users },
  { id: 'teacher', name: 'TEACHER', team: 'INTELLIGENCE', role: 'Assistance aux enseignants', level: 'L1', icon: Users },
  { id: 'progress', name: 'PROGRESS', team: 'INTELLIGENCE', role: 'Suivi des progrès et recommandations', level: 'L1', icon: Activity },
  { id: 'french', name: 'FRENCH', team: 'INTELLIGENCE', role: 'Lecture, grammaire, orthographe et rédaction française', level: 'L1', icon: Bot },
  { id: 'arabic', name: 'ARABIC', team: 'INTELLIGENCE', role: 'Arabe littéral, lecture et expression', level: 'L1', icon: Bot },
  { id: 'english', name: 'ENGLISH', team: 'INTELLIGENCE', role: 'Anglais, compréhension et expression orale/écrite', level: 'L1', icon: Bot },
  { id: 'science', name: 'SCIENCE', team: 'INTELLIGENCE', role: 'Sciences, expérimentation et raisonnement scientifique', level: 'L1', icon: GraduationCap },
  { id: 'history', name: 'HISTORY & GEO', team: 'INTELLIGENCE', role: 'Histoire, géographie et éducation civique', level: 'L1', icon: GraduationCap },
  { id: 'coding', name: 'CODING', team: 'INTELLIGENCE', role: 'Pensée informatique et initiation au code', level: 'L1', icon: Bot },
  { id: 'orientation', name: 'ORIENTATION', team: 'INTELLIGENCE', role: 'Découverte des métiers et orientation scolaire', level: 'L1', icon: GraduationCap },
];

const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Vue générale', icon: Activity },
  { id: 'agents', label: 'Agents', icon: Bot },
  { id: 'missions', label: 'Missions', icon: Workflow },
  { id: 'approvals', label: 'Validations', icon: CheckCircle2 },
  { id: 'activity', label: 'Journal', icon: Clock3 },
];

function Metric({ label, value, note, icon: Icon }: { label: string; value: string; note: string; icon: React.ElementType }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-500">{label}</span><span className="rounded-xl bg-violet-50 p-2 text-violet-600"><Icon size={18}/></span></div>
    <div className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">{value}</div>
    <div className="mt-1 text-xs text-slate-500">{note}</div>
  </div>;
}

export function CommandCenter() {
  const [tab, setTab] = useState<Tab>('overview');
  const [team, setTeam] = useState<'ALL' | 'BUILD' | 'INTELLIGENCE'>('ALL');
  const [events, setEvents] = useState<CommandEvent[]>([]);
  const [fleetStatus, setFleetStatus] = useState<FleetPayload | null>(null);
  const [fleetError, setFleetError] = useState('');
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(true);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [missionTitle, setMissionTitle] = useState('');
  const [missionDescription, setMissionDescription] = useState('');
  const [missionAgent, setMissionAgent] = useState('commander');
  const [missionTeam, setMissionTeam] = useState<'BUILD' | 'INTELLIGENCE'>('BUILD');
  const [missionGrade, setMissionGrade] = useState('CP');
  const [missionSubject, setMissionSubject] = useState('all');
  const [runningMissionId, setRunningMissionId] = useState<string | null>(null);
  const [approvalTitle, setApprovalTitle] = useState('');
  const [approvalDescription, setApprovalDescription] = useState('');
  const [approvalType, setApprovalType] = useState('code_merge');
  const [approvalTarget, setApprovalTarget] = useState('');
  const visibleAgents = agents.filter((agent) => team === 'ALL' || agent.team === team);

  const refreshEvents = async () => {
    try {
      const response = await authFetch('/api/admin/command-center');
      if (!response.ok) throw new Error(response.status === 403 ? 'Accès administrateur requis.' : 'Chargement impossible.');
      const payload = await response.json() as { events: CommandEvent[]; aiConfigured?: boolean };
      setEvents(payload.events || []);
      setAiConfigured(Boolean(payload.aiConfigured));
      setApiError('');
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Command Center indisponible.');
    } finally { setLoading(false); }
  };

  const refreshFleet = async () => {
    try {
      const response = await authFetch('/api/admin/agent-fleet');
      if (!response.ok) throw new Error('Worker non déployé ou migration de file non appliquée.');
      const payload = await response.json() as FleetPayload;
      setFleetStatus(payload);
      setFleetError('');
    } catch (error) {
      setFleetStatus(null);
      setFleetError(error instanceof Error ? error.message : 'État de la flotte indisponible.');
    }
  };

  useEffect(() => {
    void refreshEvents();
    void refreshFleet();
    const interval = window.setInterval(() => void refreshFleet(), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const missions = useMemo(() => events.filter((event) => event.action === 'mission.created'), [events]);
  const approvalRequests = useMemo(() => events.filter((event) => event.action === 'approval.requested'), [events]);
  const decisions = useMemo(() => new Set(events.filter((event) => event.action === 'approval.decided').map((event) => event.targetId)), [events]);
  const pendingApprovals = approvalRequests.filter((event) => !decisions.has(event.targetId));
  const activeAgentCount = new Set(events
    .filter((event) => event.action === 'mission.started')
    .filter((event) => !events.some((other) => other.targetId === event.targetId && ['mission.completed', 'mission.failed'].includes(other.action)))
    .map((event) => String(eventDetails(event).agentId || event.targetId))).size;

  const createMission = async () => {
    const selected = agents.find((agent) => agent.id === missionAgent);
    if (!selected || missionTitle.trim().length < 4 || (selected.id !== 'commander' && selected.team !== missionTeam)) {
      setApiError('Saisis un titre de mission valide et sélectionne un agent.');
      return;
    }
    const response = await authFetch('/api/admin/command-center/missions', {
      method: 'POST',
      body: JSON.stringify({
        title: missionTitle.trim(),
        description: missionDescription.trim(),
        agentId: selected.id,
        team: missionTeam,
        gradeCode: missionGrade,
        subjectCode: missionSubject.trim() || 'all',
        priority: 'normal',
      }),
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({})) as { error?: string };
      setApiError(payload.error || 'La mission n’a pas pu être enregistrée.');
      return;
    }
    setMissionTitle('');
    setMissionDescription('');
    await refreshEvents();
  };

  const runMission = async (id: string) => {
    setRunningMissionId(id);
    setApiError('');
    try {
      const response = await authFetch('/api/admin/command-center/missions/' + encodeURIComponent(id) + '/run', { method: 'POST' });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({})) as { error?: string };
        setApiError(payload.error || 'L’agent n’a pas pu être lancé.');
        return;
      }
      await refreshEvents();
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Erreur pendant l’exécution de l’agent.');
    } finally {
      setRunningMissionId(null);
    }
  };

  const createApprovalRequest = async () => {
    if (approvalTitle.trim().length < 4 || !approvalTarget.trim()) {
      setApiError('Renseigne le titre et la référence de l’opération à valider.');
      return;
    }
    const response = await authFetch('/api/admin/command-center/approvals', {
      method: 'POST',
      body: JSON.stringify({
        title: approvalTitle.trim(),
        description: approvalDescription.trim(),
        actionType: approvalType,
        targetRef: approvalTarget.trim(),
      }),
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({})) as { error?: string };
      setApiError(payload.error || 'La demande de validation n’a pas pu être créée.');
      return;
    }
    setApprovalTitle('');
    setApprovalDescription('');
    setApprovalTarget('');
    await refreshEvents();
  };

  const decideApproval = async (id: string, decision: 'approved' | 'rejected') => {
    const response = await authFetch('/api/admin/command-center/approvals/' + encodeURIComponent(id) + '/decision', {
      method: 'POST', body: JSON.stringify({ decision }),
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({})) as { error?: string };
      setApiError(payload.error || 'La décision n’a pas pu être enregistrée.');
      return;
    }
    await refreshEvents();
  };

  return <div className="min-h-screen bg-[#F5F3EC] px-4 py-8 sm:px-6 lg:px-8">
    <div className="mx-auto max-w-7xl">
      <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-violet-700"><Sparkles size={14}/> SAVIA / AI OPERATIONS</div>
          <h1 className="font-pro text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Command Center</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">Pilotez les équipes d’agents, suivez les missions et gardez la décision finale sur les opérations sensibles.</p>
        </div>
        <div className="flex items-center gap-2 self-start rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 md:self-auto"><PauseCircle size={16}/> MODE SÉCURISÉ · {fleetStatus?.workerHeartbeat?.isFresh ? 'WORKER EN LIGNE' : fleetStatus ? 'WORKER HORS LIGNE' : 'FLOTTE À ACTIVER'}</div>
      </div>

      <div className="mb-6 flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
        {tabs.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => setTab(id)} className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${tab === id ? 'bg-[#6256D9] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}><Icon size={16}/>{label}</button>)}
      </div>

      {tab === 'overview' && <>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Metric label="Agents référencés" value="27" note="12 BUILD · 15 INTELLIGENCE" icon={Bot}/>
          <Metric label="Missions interactives" value={String(activeAgentCount)} note="Exécution manuelle du Command Center" icon={PauseCircle}/>
          <Metric label="Jobs de fond actifs" value={String(fleetStatus?.queue.counts.processing ?? '—')} note={fleetStatus ? 'File durable · actualisation 60 s' : 'Worker à déployer'} icon={Activity}/>
          <Metric label="Missions créées" value={String(missions.length)} note="Historique persistant" icon={Workflow}/>
          <Metric label="Validations en attente" value={String(pendingApprovals.length)} note="Décision humaine requise" icon={CheckCircle2}/>
        </div>
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="font-pro text-lg font-extrabold text-slate-900">Flotte d’agents en arrière-plan</h2><p className="mt-1 text-sm text-slate-500">Revues IA quotidiennes en pédagogie, évaluation et accessibilité, couverture du programme et supervision technique périodique.</p></div>
            <button onClick={() => void refreshFleet()} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600">Actualiser</button>
          </div>
          {fleetStatus ? <>
            <div className={`mt-4 rounded-xl p-3 text-sm ${fleetStatus.workerHeartbeat?.isFresh ? 'border border-emerald-200 bg-emerald-50 text-emerald-800' : 'border border-amber-200 bg-amber-50 text-amber-800'}`}>
              {fleetStatus.workerHeartbeat?.isFresh
                ? `Worker actif · dernier signal ${new Date(fleetStatus.workerHeartbeat.lastSeenAt).toLocaleString()}`
                : 'La base de données de la file est accessible, mais aucun signal du worker n’a été reçu au cours des trois dernières minutes.'}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-4">
              {(['pending','processing','completed','failed'] as const).map((status) => <div key={status} className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{status === 'pending' ? 'En attente' : status === 'processing' ? 'En cours' : status === 'completed' ? 'Terminés' : 'En échec'}</p><p className="mt-1 text-2xl font-extrabold text-slate-900">{fleetStatus.queue.counts[status] ?? 0}</p></div>)}
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {[{name:'PEDAGO_QUALITY',cadence:'Toutes les 6 h · IA',scope:'Objectifs, progression et qualité pédagogique'},{name:'ASSESSMENT_QUALITY',cadence:'Toutes les 6 h · IA',scope:'Validité des exercices, réponses et corrections'},{name:'ACCESSIBILITY',cadence:'Toutes les 6 h · IA',scope:'Lisibilité, inclusion et charge cognitive'},{name:'CURRICULUM_DATA',cadence:'Quotidien · Données',scope:'Couverture par niveau et matière'},{name:'OFFICIAL_SOURCE_WATCH',cadence:'Quotidien',scope:'Veille des programmes et règles d’homologation officiels'},{name:'FLEET_MONITOR',cadence:'Toutes les 6 h',scope:'État de la file et des traitements'}].map((agent) => <div key={agent.name} className="rounded-xl border border-slate-200 p-3"><div className="flex items-center justify-between gap-2"><strong className="text-sm text-slate-800">{agent.name}</strong><span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">{agent.cadence}</span></div><p className="mt-2 text-xs text-slate-500">{agent.scope}</p></div>)}
            </div>
            <div className="mt-4 space-y-2">{fleetStatus.recentTasks.slice(0,5).map((task) => <div key={task.id} className="grid gap-1 border-t border-slate-100 pt-2 text-xs sm:grid-cols-[1fr_auto_auto] sm:items-center"><span className="font-semibold text-slate-700">{task.taskType}</span><span className={task.status === 'completed' ? 'font-bold text-emerald-700' : task.status === 'failed' ? 'font-bold text-rose-700' : 'font-bold text-slate-600'}>{task.status} · {task.attempts}/{task.maxAttempts}</span><span className="text-slate-400">{new Date(task.updatedAt).toLocaleString()}</span><p className="text-slate-500 sm:col-span-3">{typeof task.resultJson?.summary === 'string' ? task.resultJson.summary.slice(0, 180) : typeof task.resultJson?.publishedLessonCount === 'number' ? `${task.resultJson.publishedLessonCount} leçons publiées recensées` : task.lastError || ''}</p></div>)}</div>
          </> : <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"><strong>Activation en attente.</strong> {fleetError || 'La file de tâches n’est pas encore accessible.'} Le worker, la migration SQL et le déclencheur Cloud Scheduler doivent être activés dans Google Cloud.</div>}
        </section>
        <div className="mt-6 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between"><h2 className="font-pro text-lg font-extrabold text-slate-900">Deux équipes spécialisées</h2><button onClick={() => setTab('agents')} className="inline-flex items-center gap-1 text-xs font-bold text-violet-700">Voir les agents <ArrowRight size={14}/></button></div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-violet-100 bg-violet-50/60 p-4"><div className="flex items-center gap-2 font-extrabold text-violet-900"><Code2 size={18}/> BUILD TEAM</div><p className="mt-2 text-sm text-slate-600">Conçoit et améliore le produit, le code, l’architecture et l’expérience utilisateur.</p><p className="mt-3 text-xs font-bold text-violet-700">12 agents · accès développement uniquement</p></div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4"><div className="flex items-center gap-2 font-extrabold text-emerald-900"><GraduationCap size={18}/> INTELLIGENCE TEAM</div><p className="mt-2 text-sm text-slate-600">Prépare les expériences pédagogiques pour élèves, parents et enseignants.</p><p className="mt-3 text-xs font-bold text-emerald-700">15 agents · aucune donnée élève réelle</p></div>
            </div>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-pro text-lg font-extrabold text-slate-900">Garde-fous opérationnels</h2>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              {['Aucun agent ne peut déployer en production.','Toute fusion ou migration exige une validation humaine.','Les secrets et clés API ne sont jamais exposés aux agents.','Les agents pédagogiques n’accèdent pas aux dossiers réels des élèves.'].map((item) => <li key={item} className="flex gap-2"><ShieldCheck size={17} className="mt-0.5 shrink-0 text-emerald-600"/><span>{item}</span></li>)}
            </ul>
          </section>
        </div>
      </>}

      {tab === 'agents' && <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><h2 className="font-pro text-xl font-extrabold text-slate-900">Registre des agents</h2><p className="mt-1 text-sm text-slate-500">27 agents spécialisés · catalogue extensible · exécution soumise aux politiques serveur.</p></div><div className="flex gap-1 rounded-xl bg-slate-100 p-1">{(['ALL','BUILD','INTELLIGENCE'] as const).map((v)=><button key={v} onClick={()=>setTeam(v)} className={`rounded-lg px-3 py-2 text-xs font-bold ${team===v?'bg-white text-slate-900 shadow-sm':'text-slate-500'}`}>{v==='ALL'?'Tous':v}</button>)}</div></div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{visibleAgents.map((agent) => { const Icon = agent.icon; return <article key={agent.id} className="rounded-xl border border-slate-200 p-4"><div className="flex items-start justify-between gap-3"><div className="flex items-center gap-3"><span className="rounded-xl bg-slate-100 p-2.5 text-slate-600"><Icon size={19}/></span><div><h3 className="font-extrabold text-slate-900">{agent.name}</h3><p className="text-[10px] font-bold tracking-wider text-slate-400">{agent.team}</p></div></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">SUR DEMANDE</span></div><p className="mt-3 min-h-10 text-sm text-slate-600">{agent.role}</p><div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs"><span className="text-slate-500">Niveau d’accès</span><span className="font-extrabold text-violet-700">{agent.level}</span></div></article>; })}</div>
      </section>}

      {apiError && <div role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{apiError}</div>}
      {aiConfigured === false && <div role="status" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">Le moteur Gemini n’est pas configuré sur cet environnement. Tu peux préparer les missions, mais leur exécution IA restera indisponible jusqu’à la configuration serveur.</div>}
      {loading && <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">Chargement des événements sécurisés…</div>}

      {tab === 'missions' && <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-pro text-xl font-extrabold text-slate-900">Missions enregistrées</h2><p className="mb-4 mt-1 text-sm text-slate-500">Les missions interactives restent lancées à la demande. Les agents de fond disposent d’une file distincte et exécutent les contrôles planifiés dès que l’infrastructure est activée.</p><div className="mb-5 grid gap-3 rounded-xl border border-violet-100 bg-violet-50/40 p-4 md:grid-cols-2"><label className="text-xs font-bold text-slate-600">Titre de mission<input value={missionTitle} onChange={(e) => setMissionTitle(e.target.value)} maxLength={160} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal" placeholder="Ex. Audit des parcours CP"/></label><label className="text-xs font-bold text-slate-600">Équipe de mission<select value={missionTeam} onChange={(e) => setMissionTeam(e.target.value as 'BUILD' | 'INTELLIGENCE')} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal"><option value="BUILD">BUILD TEAM · Produit & technologie</option><option value="INTELLIGENCE">INTELLIGENCE TEAM · Pédagogie</option></select></label><label className="text-xs font-bold text-slate-600">Agent responsable<select value={missionAgent} onChange={(e) => { const id = e.target.value; setMissionAgent(id); const chosen = agents.find((agent) => agent.id === id); if (chosen && chosen.id !== 'commander') setMissionTeam(chosen.team as 'BUILD' | 'INTELLIGENCE'); }} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal">{agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name} · {agent.team}</option>)}</select></label><label className="text-xs font-bold text-slate-600">Niveau scolaire<select value={missionGrade} onChange={(e) => setMissionGrade(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal">{['CP','CE1','CE2','CM1','CM2','6e','5e','4e','3e','2nde','1re','Terminale'].map((grade) => <option key={grade} value={grade}>{grade}</option>)}</select></label><label className="text-xs font-bold text-slate-600">Code matière (facultatif)<input value={missionSubject} onChange={(e) => setMissionSubject(e.target.value)} maxLength={40} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal" placeholder="all, maths, francais, qlm"/></label><label className="text-xs font-bold text-slate-600 md:col-span-2">Description<textarea value={missionDescription} onChange={(e) => setMissionDescription(e.target.value)} maxLength={2000} rows={2} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal" placeholder="Décris le résultat attendu. La mission interactive sera lancée manuellement."/></label><div className="md:col-span-2"><button onClick={() => void createMission()} disabled={missionTitle.trim().length < 4} className="rounded-lg bg-[#6256D9] px-4 py-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Enregistrer comme brouillon</button><span className="ml-3 text-xs text-slate-500">Lancement manuel · la flotte de fond est pilotée séparément</span></div></div>{missions.length === 0 ? <EmptyState icon={Workflow} title="Aucune mission enregistrée" text="Les missions créées via l’API sécurisée apparaîtront ici."/> : <div className="space-y-3">{missions.map((event) => { const d=eventDetails(event); const started=events.some((e)=>e.targetId===event.targetId && e.action==='mission.started'); const completed=events.find((e)=>e.targetId===event.targetId && e.action==='mission.completed'); const failed=events.some((e)=>e.targetId===event.targetId && e.action==='mission.failed'); const result=completed ? eventDetails(completed).result as {summary?:string;deliverable?:string;risks?:string[];assumptions?:string[];nextActions?:string[]} : undefined; return <article key={event.id} className="rounded-xl border border-slate-200 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold text-slate-900">{String(d.title || event.targetId)}</h3><span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600">{completed?'TERMINÉE':failed?'ÉCHEC':started?'EN COURS':'BROUILLON'}</span></div><p className="mt-2 text-sm text-slate-600">{String(d.description || '')}</p><p className="mt-3 text-xs text-slate-400">Agent : {String(d.agentId || 'non défini')} · Équipe : {String(d.team || '—')} · Niveau : {String(d.gradeCode || 'CP')} · Matière : {String(d.subjectCode || 'all')} · {new Date(event.createdAt).toLocaleString()}</p>{result && <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/50 p-4"><p className="text-sm font-bold text-emerald-900">{result.summary}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{result.deliverable}</p>{result.risks?.length ? <p className="mt-3 text-xs text-amber-800">Points de vigilance : {result.risks.join(' · ')}</p> : null}{result.assumptions?.length ? <p className="mt-2 text-xs text-slate-600">Hypothèses : {result.assumptions.join(' · ')}</p> : null}{result.nextActions?.length ? <p className="mt-2 text-xs font-semibold text-violet-700">Prochaines étapes : {result.nextActions.join(' · ')}</p> : null}</div>}{!started && !completed && !failed && <button onClick={() => void runMission(event.targetId)} disabled={runningMissionId!==null} className="mt-4 rounded-lg bg-[#6256D9] px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{runningMissionId===event.targetId?'Agent en cours…':'Lancer l’agent IA'}</button>}</article>; })}</div>}</section>}
      {tab === 'approvals' && <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-pro text-xl font-extrabold text-slate-900">Validations humaines</h2><p className="mb-4 mt-1 text-sm text-slate-500">Une décision est journalisée. Elle ne déclenche jamais automatiquement la fusion, la migration ou le déploiement.</p><div className="mb-5 grid gap-3 rounded-xl border border-amber-100 bg-amber-50/40 p-4 md:grid-cols-2"><label className="text-xs font-bold text-slate-600">Objet de la validation<input value={approvalTitle} onChange={(e) => setApprovalTitle(e.target.value)} maxLength={160} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal" placeholder="Ex. Autoriser la migration SQL"/></label><label className="text-xs font-bold text-slate-600">Nature de l’opération<select value={approvalType} onChange={(e) => setApprovalType(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal"><option value="code_merge">Fusion de code</option><option value="database_migration">Migration de base</option><option value="content_publish">Publication de contenu</option><option value="production_deploy">Déploiement production</option><option value="security_change">Modification sécurité</option></select></label><label className="text-xs font-bold text-slate-600 md:col-span-2">Référence de l’opération<input value={approvalTarget} onChange={(e) => setApprovalTarget(e.target.value)} maxLength={200} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal" placeholder="Lien PR, identifiant migration ou référence"/></label><label className="text-xs font-bold text-slate-600 md:col-span-2">Contexte<textarea value={approvalDescription} onChange={(e) => setApprovalDescription(e.target.value)} maxLength={2000} rows={2} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal" placeholder="Explique les impacts et les contrôles effectués."/></label><div className="md:col-span-2"><button onClick={() => void createApprovalRequest()} disabled={approvalTitle.trim().length < 4 || !approvalTarget.trim()} className="rounded-lg bg-amber-600 px-4 py-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Soumettre pour validation indépendante</button><span className="ml-3 text-xs text-slate-500">Le demandeur ne peut pas approuver sa propre demande.</span></div></div>{pendingApprovals.length === 0 ? <EmptyState icon={LockKeyhole} title="Aucune validation en attente" text="Les demandes de validation apparaîtront ici."/> : <div className="space-y-3">{pendingApprovals.map((event) => { const d=eventDetails(event); return <article key={event.id} className="rounded-xl border border-amber-200 bg-amber-50/40 p-4"><h3 className="font-bold text-slate-900">{String(d.title || event.targetId)}</h3><p className="mt-2 text-sm text-slate-600">{String(d.description || '')}</p><p className="mt-2 text-xs text-slate-500">Type : {String(d.actionType || '—')} · Référence : {String(d.targetRef || '—')}</p><div className="mt-4 flex gap-2"><button onClick={() => void decideApproval(event.targetId,'approved')} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white">Approuver</button><button onClick={() => void decideApproval(event.targetId,'rejected')} className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-700">Rejeter</button></div></article>; })}</div>}</section>}
      {tab === 'activity' && <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><h2 className="font-pro text-xl font-extrabold text-slate-900">Journal d’activité</h2><button onClick={() => void refreshEvents()} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600">Actualiser</button></div>{events.length === 0 ? <EmptyState icon={Clock3} title="Aucun événement enregistré" text="Les opérations du Command Center apparaîtront ici."/> : <div className="mt-4 divide-y divide-slate-100">{events.map((event) => <div key={event.id} className="py-3"><div className="flex flex-wrap justify-between gap-2"><span className="text-sm font-bold text-slate-800">{event.action}</span><span className="text-xs text-slate-400">{new Date(event.createdAt).toLocaleString()}</span></div><p className="mt-1 text-xs text-slate-500">Référence : {event.targetId} · Administrateur ID : {event.actorUserId ?? '—'}</p></div>)}</div>}</section>}

      <div className="mt-6 flex items-start gap-3 rounded-xl border border-slate-200 bg-white/70 p-4 text-xs leading-5 text-slate-500"><ShieldCheck size={17} className="mt-0.5 shrink-0 text-emerald-600"/><p><strong className="text-slate-700">Transparence :</strong> les missions interactives sont journalisées et la file des agents de fond est séparée. Les agents de fond ne publient pas de contenu et n’accèdent à aucune donnée personnelle d’élève.</p></div>
    </div>
  </div>;
}

function EmptyState({ icon: Icon, title, text }: { icon: React.ElementType; title: string; text: string }) {
  return <section className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm"><span className="rounded-2xl bg-violet-50 p-4 text-violet-600"><Icon size={28}/></span><h2 className="mt-4 font-pro text-xl font-extrabold text-slate-900">{title}</h2><p className="mt-2 max-w-lg text-sm leading-6 text-slate-500">{text}</p></section>;
}
