import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  FilePlus2,
  Layers,
  Plus,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { GRADES, SUBJECTS } from '../data/curriculumCatalog.ts';
import { authFetch } from '../lib/firebase.ts';
import type {
  AccountBundle,
  EngineExercise,
  EngineExerciseType,
  ExerciseDifficulty,
  LearningDomain,
  PedagogicalLesson,
  PedagogicalReferential,
  PublicationStatus,
} from '../types/savia.ts';

interface AdminPedagogyStudioProps {
  mode: 'content_manager' | 'admin';
  account: AccountBundle;
  onAccountUpdated: (bundle: AccountBundle) => void;
}

interface AdminOverviewData {
  referentials: PedagogicalReferential[];
  domains: LearningDomain[];
  lessons: PedagogicalLesson[];
  exercises: EngineExercise[];
}

export const AdminPedagogyStudio: React.FC<AdminPedagogyStudioProps> = ({
  mode,
  account,
  onAccountUpdated,
}) => {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState<'lessons' | 'exercises' | 'domains' | 'referentials' | 'gamification'>('lessons');

  // Gamification admin state
  const [gamifData, setGamifData] = useState<{
    badges: Array<{ code: string; title: string; description: string; conditionType: string; conditionValue: number; rewardStars: number }>;
    missions: Array<{ code: string; gradeCode: string; worldKey: string; subjectCode: string; title: string; targetCount: number; rewardStars: number }>;
    challenges: Array<{ code: string; title: string; targetStars: number; currentStars: number }>;
  } | null>(null);
  const [gBadgeCode, setGBadgeCode] = useState('');
  const [gBadgeTitle, setGBadgeTitle] = useState('');
  const [gBadgeDesc, setGBadgeDesc] = useState('');
  const [gBadgeTarget, setGBadgeTarget] = useState(3);
  const [gBadgeStars, setGBadgeStars] = useState(12);
  const [gMissionCode, setGMissionCode] = useState('');
  const [gMissionGrade, setGMissionGrade] = useState('CP');
  const [gMissionWorld, setGMissionWorld] = useState('monde_des_mots');
  const [gMissionTitle, setGMissionTitle] = useState('');
  const [gMissionDesc, setGMissionDesc] = useState('');
  const [gMissionStars, setGMissionStars] = useState(8);

  // Referential form
  const [refCode, setRefCode] = useState('AEFE-TN-2026');
  const [refTitle, setRefTitle] = useState('');
  const [refVersion, setRefVersion] = useState('v2.1');
  const [refSource, setRefSource] = useState('');
  const [refSourceUrl, setRefSourceUrl] = useState('');
  const [refAuthority, setRefAuthority] = useState('Ministère de l’Éducation nationale');
  const [refPublishedAt, setRefPublishedAt] = useState('');
  const [refEffectiveFrom, setRefEffectiveFrom] = useState('2026-2027');
  const [refEffectiveTo, setRefEffectiveTo] = useState('');
  const [refSupersedesCode, setRefSupersedesCode] = useState('');
  const [refVerificationStatus, setRefVerificationStatus] = useState<'unverified' | 'source_verified' | 'pedagogically_reviewed'>('unverified');
  const [refTunisia, setRefTunisia] = useState('');
  const [refDisclaimer, setRefDisclaimer] = useState('');

  // Domain form
  const [domGrade, setDomGrade] = useState('CP');
  const [domSubject, setDomSubject] = useState('francais');
  const [domPeriod, setDomPeriod] = useState('P1');
  const [domTitle, setDomTitle] = useState('');
  const [domDesc, setDomDesc] = useState('');

  // 10-step Lesson editor state
  const [editingLessonId, setEditingLessonId] = useState<number | undefined>(undefined);
  const [lesGrade, setLesGrade] = useState('CP');
  const [lesPeriod, setLesPeriod] = useState('P1');
  const [lesSubject, setLesSubject] = useState('francais');
  const [lesDomainCode, setLesDomainCode] = useState('cp-fr-alphabet');
  const [lesChapterTitle, setLesChapterTitle] = useState('');
  const [lesTitle, setLesTitle] = useState('');
  const [lesStatus, setLesStatus] = useState<PublicationStatus>('draft');
  const [lesTunisiaNote, setLesTunisiaNote] = useState('');
  const [lesObjective, setLesObjective] = useState('');
  const [lesCompTitle, setLesCompTitle] = useState('');
  const [lesPrereqText, setLesPrereqText] = useState('');
  const [lesExplanation, setLesExplanation] = useState('');
  const [lesExampleItems, setLesExampleItems] = useState('');
  const [lesActivityInstruction, setLesActivityInstruction] = useState('');
  const [lesCorrectionText, setLesCorrectionText] = useState('');
  const [lesEvalTitle, setLesEvalTitle] = useState('Évaluation finale');
  const [lesMasteryMsg, setLesMasteryMsg] = useState('Bravo ! Notion maîtrisée.');

  // Exercise creation state
  const [exLessonId, setExLessonId] = useState<number>(0);
  const [exType, setExType] = useState<EngineExerciseType>('mcq');
  const [exDifficulty, setExDifficulty] = useState<ExerciseDifficulty>('entrainement');
  const [exCompCode, setExCompCode] = useState('CP-COMP-NEW');
  const [exCompTitle, setExCompTitle] = useState('Compétence ciblée');
  const [exPrompt, setExPrompt] = useState('');
  const [exReadingPassage, setExReadingPassage] = useState('');
  const [exAudioText, setExAudioText] = useState('');
  const [exOptionsText, setExOptionsText] = useState('Option A | Option B | Option C');
  const [exExpected, setExExpected] = useState('Option A');
  const [exHint, setExHint] = useState('');
  const [exExplanation, setExExplanation] = useState('');

  const loadOverview = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await authFetch('/api/pedagogy/admin/overview');
      if (res.status === 403) {
        setForbidden(true);
        setLoading(false);
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Erreur de chargement.');
      } else {
        setForbidden(false);
        setData(json);
        if (json.lessons?.length > 0 && exLessonId === 0) {
          setExLessonId(json.lessons[0].id);
        }
        if (json.referentials?.length > 0 && !refTitle) {
          const r = json.referentials[0];
          setRefCode(r.code);
          setRefTitle(r.title);
          setRefVersion(r.versionLabel);
          setRefSource(r.sourceReference);
          setRefSourceUrl(r.sourceUrl || '');
          setRefAuthority(r.sourceAuthority || 'Ministère de l’Éducation nationale');
          setRefPublishedAt(r.sourcePublishedAt ? r.sourcePublishedAt.slice(0, 10) : '');
          setRefEffectiveFrom(r.effectiveFromSchoolYear || r.schoolYear);
          setRefEffectiveTo(r.effectiveToSchoolYear || '');
          setRefSupersedesCode(r.supersedesCode || '');
          setRefVerificationStatus(r.verificationStatus || 'unverified');
          setRefTunisia(r.tunisiaAdaptationSummary);
          setRefDisclaimer(r.nonOfficialDisclaimer);
        }
        const gamifRes = await authFetch('/api/gamification/admin/overview');
        if (gamifRes.ok) {
          setGamifData(await gamifRes.json());
        }
      }
    } catch {
      setErrorMsg('Impossible de joindre le studio pédagogique.');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account.user.role, mode]);

  const handleActivateAdminRole = async () => {
    try {
      const res = await authFetch('/api/account/profile', {
        method: 'PATCH',
        body: JSON.stringify({ role: mode }),
      });
      if (res.ok) {
        const bundle = (await res.json()) as AccountBundle;
        onAccountUpdated(bundle);
        setForbidden(false);
        loadOverview();
      }
    } catch {
      setErrorMsg('Impossible d’activer ce rôle.');
    }
  };

  if (forbidden) {
    return (
      <div className="p-6 rounded-3xl bg-[#FFF5DF] border border-[#FFB84D]/50 space-y-4">
        <div className="flex items-center gap-2.5">
          <Shield className="w-5 h-5 text-[#B56900]" />
          <h3 className="font-display font-bold text-lg text-[#1E1B3A]">
            Autorisation requise pour le Studio Pédagogique
          </h3>
        </div>
        <p className="text-sm text-[#1E1B3A]/80">
          Votre compte est actuellement connecté avec le rôle <strong>{account.user.role}</strong>.
          Pour créer, modifier et publier des référentiels, leçons et exercices, activez le profil{' '}
          <strong>{mode === 'admin' ? 'Administrateur' : 'Gestionnaire de contenus'}</strong>.
        </p>
        <button
          type="button"
          onClick={handleActivateAdminRole}
          className="px-5 py-2.5 rounded-full bg-[#6256D9] text-white text-xs font-bold cursor-pointer"
        >
          Activer le profil {mode === 'admin' ? 'Administrateur' : 'Gestionnaire de contenus'}
        </button>
      </div>
    );
  }

  const handleSaveReferential = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');
    const existing = data?.referentials.find((r) => r.code === refCode);
    const res = await authFetch('/api/pedagogy/admin/referentials', {
      method: 'POST',
      body: JSON.stringify({
        id: existing?.id,
        code: refCode,
        title: refTitle,
        versionLabel: refVersion,
        sourceTitle: refTitle,
        sourceReference: refSource,
        sourceUrl: refSourceUrl,
        sourceAuthority: refAuthority,
        sourcePublishedAt: refPublishedAt || undefined,
        effectiveFromSchoolYear: refEffectiveFrom,
        effectiveToSchoolYear: refEffectiveTo,
        supersedesCode: refSupersedesCode,
        ...(mode === 'admin' ? { verificationStatus: refVerificationStatus } : {}),
        tunisiaAdaptationSummary: refTunisia,
        nonOfficialDisclaimer: refDisclaimer,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setData(json);
      setStatusMsg('Référentiel et documentation des sources sauvegardés en base.');
    } else {
      setErrorMsg(json.error || 'Erreur lors de la sauvegarde.');
    }
  };

  const handleCreateDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!domTitle.trim()) return;
    const subjLabel = SUBJECTS.find((s) => s.code === domSubject)?.name || domSubject;
    const res = await authFetch('/api/pedagogy/admin/domains', {
      method: 'POST',
      body: JSON.stringify({
        gradeCode: domGrade,
        subjectCode: domSubject,
        subjectLabel: subjLabel,
        periodCode: domPeriod,
        title: domTitle,
        description: domDesc,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setData(json);
      setDomTitle('');
      setDomDesc('');
      setStatusMsg('Nouveau domaine d’apprentissage enregistré.');
    } else {
      setErrorMsg(json.error || 'Erreur création domaine.');
    }
  };

  const loadLessonIntoEditor = (l: PedagogicalLesson) => {
    setEditingLessonId(l.id);
    setLesGrade(l.gradeCode);
    setLesPeriod(l.periodCode);
    setLesSubject(l.subjectCode);
    setLesDomainCode(l.domainCode);
    setLesChapterTitle(l.chapterTitle);
    setLesTitle(l.lessonTitle);
    setLesStatus(l.publicationStatus);
    setLesTunisiaNote(l.tunisiaAdaptationNote || '');
    setLesObjective(l.objective);
    setLesCompTitle(l.competenciesJson[0]?.title || '');
    setLesPrereqText(l.prerequisitesJson.join(' | '));
    setLesExplanation(l.levelExplanation);
    setLesExampleItems(l.illustratedExampleJson.items.join(' | '));
    setLesActivityInstruction(l.interactiveActivityJson.instruction);
    setLesCorrectionText(l.detailedCorrectionJson[0]?.explanation || '');
    setLesEvalTitle(l.finalEvaluationJson.title);
    setLesMasteryMsg(l.masterySummaryJson.successMessage);
    setActiveTab('lessons');
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');
    const subjLabel = SUBJECTS.find((s) => s.code === lesSubject)?.name || lesSubject;
    const domObj = data?.domains.find((d) => d.code === lesDomainCode);

    const res = await authFetch('/api/pedagogy/admin/lessons', {
      method: 'POST',
      body: JSON.stringify({
        id: editingLessonId,
        gradeCode: lesGrade,
        periodCode: lesPeriod,
        subjectCode: lesSubject,
        subjectLabel: subjLabel,
        domainCode: lesDomainCode,
        domainTitle: domObj?.title || lesDomainCode,
        chapterTitle: lesChapterTitle || lesTitle,
        lessonTitle: lesTitle,
        publicationStatus: lesStatus,
        tunisiaAdaptationNote: lesTunisiaNote,
        objective: lesObjective,
        competenciesJson: [
          {
            code: `${lesGrade}-${lesSubject.toUpperCase()}-C1`,
            title: lesCompTitle || lesTitle,
            description: lesObjective,
          },
        ],
        prerequisitesJson: lesPrereqText
          .split('|')
          .map((s) => s.trim())
          .filter(Boolean),
        levelExplanation: lesExplanation,
        illustratedExampleJson: {
          title: 'Exemple illustré',
          visualType: 'cards',
          prompt: 'Observe ces repères :',
          items: lesExampleItems
            .split('|')
            .map((s) => s.trim())
            .filter(Boolean),
          caption: 'Illustration pédagogique SAVIA',
        },
        interactiveActivityJson: {
          title: 'Activité de découverte',
          instruction: lesActivityInstruction || 'Choisis la bonne affirmation.',
          activityType: 'tap_select',
          items: [
            { id: 'i1', label: 'Oui, c’est exact', isCorrect: true },
            { id: 'i2', label: 'Non, à revoir', isCorrect: false },
          ],
          feedbackSuccess: 'Bravo ! Activité validée.',
        },
        detailedCorrectionJson: [
          {
            stepLabel: 'Méthode clé',
            explanation: lesCorrectionText || lesExplanation,
            tip: 'Relis attentivement chaque mot ou nombre.',
          },
        ],
        finalEvaluationJson: {
          title: lesEvalTitle || 'Évaluation finale',
          passingScore: 70,
          durationMinutes: 5,
          summaryPrompt: 'Vérifions tes acquis sur cette leçon.',
        },
        masterySummaryJson: {
          successMessage: lesMasteryMsg || 'Bravo ! Tu maîtrises cette leçon.',
          reviewAdvice: 'Continue à pratiquer régulièrement.',
          nextStepLabel: 'Revenir au parcours',
          rewardStars: 3,
          rewardXp: 40,
        },
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setData(json.overview);
      setEditingLessonId(undefined);
      setLesTitle('');
      setLesObjective('');
      setLesExplanation('');
      setStatusMsg('Leçon en 10 rubriques enregistrée dans Cloud SQL.');
    } else {
      setErrorMsg(json.error || 'Erreur lors de la sauvegarde de la leçon.');
    }
  };

  const handleQuickLessonStatus = async (lessonId: number, publicationStatus: PublicationStatus) => {
    const res = await authFetch(`/api/pedagogy/admin/lessons/${lessonId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ publicationStatus }),
    });
    const json = await res.json();
    if (res.ok) {
      setData(json);
      setStatusMsg(`Statut mis à jour vers « ${publicationStatus} ».`);
    }
  };

  const handleCreateExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetLesson = data?.lessons.find((l) => l.id === exLessonId);
    if (!targetLesson || !exPrompt.trim()) return;

    const splitOpts = exOptionsText
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);

    const matchingPairs =
      exType === 'matching' || exType === 'drag_drop'
        ? splitOpts
            .filter((o) => o.includes('='))
            .map((o) => {
              const [left, right] = o.split('=');
              return { left: (left || '').trim(), right: (right || '').trim() };
            })
        : [];

    const res = await authFetch('/api/pedagogy/admin/exercises', {
      method: 'POST',
      body: JSON.stringify({
        lessonId: targetLesson.id,
        gradeCode: targetLesson.gradeCode,
        subjectCode: targetLesson.subjectCode,
        domainCode: targetLesson.domainCode,
        competencyCode: exCompCode,
        competencyTitle: exCompTitle,
        difficulty: exDifficulty,
        exerciseType: exType,
        prompt: exPrompt,
        readingPassage: exReadingPassage,
        audioText: exAudioText,
        optionsJson: splitOpts,
        orderedItemsJson: exType === 'ranking' ? splitOpts : [],
        matchingPairsJson: matchingPairs,
        expectedAnswer: exExpected,
        hintText: exHint,
        explanationText: exExplanation || 'Relis la règle de la leçon.',
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setData(json);
      setExPrompt('');
      setStatusMsg('Exercice multi-format ajouté à la banque.');
    } else {
      setErrorMsg(json.error || 'Erreur création exercice.');
    }
  };

  const handleDeleteExercise = async (id: number) => {
    const res = await authFetch(`/api/pedagogy/admin/exercises/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (res.ok) {
      setData(json);
      setStatusMsg('Exercice supprimé.');
    }
  };

  const handleSaveAdminBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');
    const res = await authFetch('/api/gamification/admin/badges', {
      method: 'POST',
      body: JSON.stringify({
        code: gBadgeCode.trim() || `badge_${Date.now()}`,
        title: gBadgeTitle.trim(),
        description: gBadgeDesc.trim(),
        conditionType: 'total_stars',
        conditionTarget: 'all',
        conditionValue: gBadgeTarget,
        rewardStars: gBadgeStars,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setGamifData(json);
      setGBadgeCode('');
      setGBadgeTitle('');
      setGBadgeDesc('');
      setStatusMsg('Badge SAVIA enregistré côté serveur.');
    } else {
      setErrorMsg(json.error || 'Erreur enregistrement badge.');
    }
  };

  const handleSaveAdminMission = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');
    const res = await authFetch('/api/gamification/admin/missions', {
      method: 'POST',
      body: JSON.stringify({
        code: gMissionCode.trim() || `mission_${Date.now()}`,
        gradeCode: gMissionGrade,
        worldKey: gMissionWorld,
        subjectCode:
          gMissionWorld === 'royaume_nombres'
            ? 'maths'
            : gMissionWorld === 'planete_decouverte'
              ? 'qlm'
              : 'francais',
        title: gMissionTitle.trim(),
        description: gMissionDesc.trim(),
        missionType: 'discovery',
        targetCount: 1,
        rewardStars: gMissionStars,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setGamifData(json);
      setGMissionCode('');
      setGMissionTitle('');
      setGMissionDesc('');
      setStatusMsg('Mission quotidienne enregistrée.');
    } else {
      setErrorMsg(json.error || 'Erreur enregistrement mission.');
    }
  };

  if (loading || !data) {
    return (
      <div className="p-6 rounded-3xl bg-white border border-[#6256D9]/15 text-sm text-[#1E1B3A]/75">
        Chargement du Studio Pédagogique (Cloud SQL)…
      </div>
    );
  }

  return (
    <section className="rounded-[28px] bg-white border-2 border-[#6256D9]/20 shadow-sm p-6 sm:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6256D9]">
            <Sparkles className="w-4 h-4 text-[#FFB84D]" />
            Studio Pédagogique Persistant (PostgreSQL)
          </span>
          <h2 className="font-display font-bold text-2xl text-[#1E1B3A] mt-0.5">
            Administration des programmes, leçons (10 rubriques) & exercices
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'lessons', label: `Leçons (${data.lessons.length})` },
              { id: 'exercises', label: `Exercices (${data.exercises.length})` },
              { id: 'domains', label: `Domaines (${data.domains.length})` },
              { id: 'referentials', label: `Référentiels (${data.referentials.length})` },
              { id: 'gamification', label: `Badges & Missions (${gamifData?.badges.length ?? 0})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer ${
                activeTab === t.id
                  ? 'bg-[#6256D9] text-white'
                  : 'bg-[#F5F3EC] text-[#1E1B3A]/80 hover:bg-[#EFEBFD]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {(statusMsg || errorMsg) && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-bold border ${
            errorMsg
              ? 'bg-[#FFEBEF] border-[#FF7185] text-[#1E1B3A]'
              : 'bg-[#E8F9F3] border-[#46C7A5] text-[#0E7C61]'
          }`}
        >
          {errorMsg || statusMsg}
        </div>
      )}

      {/* TAB 1: 10-STEP LESSONS CRUD & WORKFLOW */}
      {activeTab === 'lessons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveLesson}
            className="lg:col-span-6 p-5 rounded-3xl bg-[#FAF9FE] border border-[#6256D9]/15 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-base text-[#1E1B3A] inline-flex items-center gap-2">
                <FilePlus2 className="w-4 h-4 text-[#6256D9]" />
                {editingLessonId ? `Modifier la leçon #${editingLessonId}` : 'Créer une leçon (10 rubriques)'}
              </h3>
              {editingLessonId && (
                <button
                  type="button"
                  onClick={() => setEditingLessonId(undefined)}
                  className="text-xs font-bold text-[#6256D9] cursor-pointer"
                >
                  + Nouvelle
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <select
                value={lesGrade}
                onChange={(e) => setLesGrade(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-bold"
              >
                {GRADES.map((g) => (
                  <option key={g.code} value={g.code}>
                    {g.code}
                  </option>
                ))}
              </select>
              <select
                value={lesPeriod}
                onChange={(e) => setLesPeriod(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-bold"
              >
                {['P1', 'P2', 'P3', 'P4', 'P5'].map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <select
                value={lesSubject}
                onChange={(e) => setLesSubject(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-bold"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={lesDomainCode}
              onChange={(e) => setLesDomainCode(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-bold"
            >
              {data.domains.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.gradeCode} · {d.subjectLabel} — {d.title}
                </option>
              ))}
            </select>

            <input
              value={lesChapterTitle}
              onChange={(e) => setLesChapterTitle(e.target.value)}
              placeholder="Titre du chapitre"
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-semibold"
            />
            <input
              required
              value={lesTitle}
              onChange={(e) => setLesTitle(e.target.value)}
              placeholder="Titre de la leçon *"
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-sm font-bold"
            />
            <textarea
              required
              rows={2}
              value={lesObjective}
              onChange={(e) => setLesObjective(e.target.value)}
              placeholder="1. Objectif pédagogique *"
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                value={lesCompTitle}
                onChange={(e) => setLesCompTitle(e.target.value)}
                placeholder="2. Compétence visée"
                className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
              />
              <input
                value={lesPrereqText}
                onChange={(e) => setLesPrereqText(e.target.value)}
                placeholder="3. Prérequis (séparés par | )"
                className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
              />
            </div>
            <textarea
              required
              rows={3}
              value={lesExplanation}
              onChange={(e) => setLesExplanation(e.target.value)}
              placeholder="4. Explication adaptée au niveau *"
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
            />
            <input
              value={lesExampleItems}
              onChange={(e) => setLesExampleItems(e.target.value)}
              placeholder="5. Exemples illustrés (séparés par | )"
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
            />
            <input
              value={lesActivityInstruction}
              onChange={(e) => setLesActivityInstruction(e.target.value)}
              placeholder="6. Consigne activité interactive"
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
            />
            <input
              value={lesCorrectionText}
              onChange={(e) => setLesCorrectionText(e.target.value)}
              placeholder="8. Correction détaillée & astuce"
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={lesEvalTitle}
                onChange={(e) => setLesEvalTitle(e.target.value)}
                placeholder="9. Titre évaluation"
                className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
              />
              <input
                value={lesMasteryMsg}
                onChange={(e) => setLesMasteryMsg(e.target.value)}
                placeholder="10. Message bilan maîtrise"
                className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
              />
            </div>
            <input
              value={lesTunisiaNote}
              onChange={(e) => setLesTunisiaNote(e.target.value)}
              placeholder="Note d’adaptation Tunisie (optionnel)"
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
            />

            <div className="flex items-center justify-between gap-3 pt-1">
              <select
                value={lesStatus}
                onChange={(e) => setLesStatus(e.target.value as PublicationStatus)}
                className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-bold"
              >
                <option value="draft">Brouillon</option>
                <option value="review">En révision</option>
                <option value="published">Publiée</option>
              </select>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-[#6256D9] text-white text-xs font-bold cursor-pointer"
              >
                {editingLessonId ? 'Mettre à jour la leçon' : 'Enregistrer la leçon'}
              </button>
            </div>
          </form>

          <div className="lg:col-span-6 space-y-2.5 max-h-[620px] overflow-y-auto pr-1">
            {data.lessons.map((l) => (
              <div
                key={l.id}
                className="p-4 rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#6256D9]">
                    <span>
                      {l.gradeCode} · {l.subjectLabel} · {l.periodCode}
                    </span>
                    <span>· v{l.versionNumber}</span>
                    <span>· {l.exercises?.length ?? 0} ex.</span>
                  </div>
                  <p className="font-bold text-sm text-[#1E1B3A] truncate">{l.lessonTitle}</p>
                  <p className="text-[11px] text-[#1E1B3A]/65 truncate">{l.domainTitle}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => loadLessonIntoEditor(l)}
                    className="px-3 py-1.5 rounded-full bg-white border border-[#6256D9]/25 text-xs font-bold text-[#6256D9] cursor-pointer"
                  >
                    Éditer
                  </button>
                  <select
                    value={l.publicationStatus}
                    onChange={(e) =>
                      handleQuickLessonStatus(l.id, e.target.value as PublicationStatus)
                    }
                    className="px-2.5 py-1.5 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-bold"
                  >
                    <option value="draft">Brouillon</option>
                    <option value="review">Révision</option>
                    <option value="published">Publié</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: MULTI-FORMAT EXERCISES CRUD */}
      {activeTab === 'exercises' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateExercise}
            className="lg:col-span-5 p-5 rounded-3xl bg-[#FAF9FE] border border-[#6256D9]/15 space-y-3"
          >
            <h3 className="font-display font-bold text-base text-[#1E1B3A] inline-flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#6256D9]" /> Ajouter un exercice (9 formats)
            </h3>

            <select
              value={exLessonId}
              onChange={(e) => setExLessonId(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-bold"
            >
              {data.lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  #{l.id} · {l.gradeCode} — {l.lessonTitle}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={exType}
                onChange={(e) => setExType(e.target.value as EngineExerciseType)}
                className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-bold"
              >
                <option value="mcq">QCM</option>
                <option value="drag_drop">Glisser-déposer</option>
                <option value="matching">Associations</option>
                <option value="dictation">Dictée</option>
                <option value="short_answer">Réponse courte</option>
                <option value="calculation">Calcul</option>
                <option value="ranking">Classement</option>
                <option value="reading_comp">Compréhension écrite</option>
                <option value="audio">Audio</option>
              </select>
              <select
                value={exDifficulty}
                onChange={(e) => setExDifficulty(e.target.value as ExerciseDifficulty)}
                className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-bold"
              >
                <option value="decouverte">Découverte</option>
                <option value="entrainement">Entraînement</option>
                <option value="approfondissement">Approfondissement</option>
                <option value="evaluation">Évaluation finale</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                value={exCompCode}
                onChange={(e) => setExCompCode(e.target.value)}
                placeholder="Code compétence"
                className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
              />
              <input
                value={exCompTitle}
                onChange={(e) => setExCompTitle(e.target.value)}
                placeholder="Nom compétence"
                className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
              />
            </div>

            <textarea
              required
              rows={2}
              value={exPrompt}
              onChange={(e) => setExPrompt(e.target.value)}
              placeholder="Consigne de l’exercice *"
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
            />
            {exType === 'reading_comp' && (
              <textarea
                rows={2}
                value={exReadingPassage}
                onChange={(e) => setExReadingPassage(e.target.value)}
                placeholder="Texte de compréhension écrite"
                className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
              />
            )}
            {(exType === 'dictation' || exType === 'audio') && (
              <input
                value={exAudioText}
                onChange={(e) => setExAudioText(e.target.value)}
                placeholder="Phrase ou mot prononcé en audio"
                className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
              />
            )}
            <input
              value={exOptionsText}
              onChange={(e) => setExOptionsText(e.target.value)}
              placeholder="Options (séparées par | ; ou A=1 | B=2 pour associations)"
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
            />
            <input
              required
              value={exExpected}
              onChange={(e) => setExExpected(e.target.value)}
              placeholder="Réponse attendue *"
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-bold"
            />
            <input
              value={exHint}
              onChange={(e) => setExHint(e.target.value)}
              placeholder="Indice bienveillant de Savi/Savia"
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
            />
            <input
              value={exExplanation}
              onChange={(e) => setExExplanation(e.target.value)}
              placeholder="Correction détaillée"
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
            />

            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-[#6256D9] text-white text-xs font-bold cursor-pointer"
            >
              Ajouter l’exercice
            </button>
          </form>

          <div className="lg:col-span-7 space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {data.exercises.map((ex) => (
              <div
                key={ex.id}
                className="p-4 rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/15 flex items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-bold text-[#6256D9]">
                    <span>{ex.gradeCode}</span>
                    <span>· {ex.exerciseType}</span>
                    <span>· {ex.difficulty}</span>
                    <span>· {ex.competencyCode}</span>
                  </div>
                  <p className="text-xs font-bold text-[#1E1B3A]">{ex.prompt}</p>
                  <p className="text-[11px] text-[#0E7C61] font-semibold">
                    Réponse : {ex.expectedAnswer}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteExercise(ex.id)}
                  aria-label="Supprimer l'exercice"
                  className="p-2 rounded-xl bg-white text-[#FF7185] hover:bg-[#FFEBEF] shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: DOMAINS */}
      {activeTab === 'domains' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateDomain}
            className="lg:col-span-5 p-5 rounded-3xl bg-[#FAF9FE] border border-[#6256D9]/15 space-y-3 self-start"
          >
            <h3 className="font-display font-bold text-base text-[#1E1B3A] inline-flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#6256D9]" /> Nouveau domaine d’apprentissage
            </h3>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={domGrade}
                onChange={(e) => setDomGrade(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-bold"
              >
                {GRADES.map((g) => (
                  <option key={g.code} value={g.code}>
                    {g.code}
                  </option>
                ))}
              </select>
              <select
                value={domSubject}
                onChange={(e) => setDomSubject(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-bold"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                value={domPeriod}
                onChange={(e) => setDomPeriod(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-bold"
              >
                {['P1', 'P2', 'P3', 'P4', 'P5'].map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <input
              required
              value={domTitle}
              onChange={(e) => setDomTitle(e.target.value)}
              placeholder="Titre du domaine (ex. Fractions décimales)"
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-sm font-semibold"
            />
            <textarea
              rows={2}
              value={domDesc}
              onChange={(e) => setDomDesc(e.target.value)}
              placeholder="Description des attendus..."
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-[#6256D9] text-white text-xs font-bold cursor-pointer"
            >
              Ajouter le domaine
            </button>
          </form>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[480px] overflow-y-auto pr-1">
            {data.domains.map((d) => (
              <div
                key={d.code}
                className="p-4 rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/15 space-y-1"
              >
                <p className="text-[11px] font-bold text-[#6256D9]">
                  {d.gradeCode} · {d.subjectLabel} · {d.periodCode}
                </p>
                <p className="font-bold text-sm text-[#1E1B3A]">{d.title}</p>
                <p className="text-xs text-[#1E1B3A]/70">{d.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: REFERENTIALS & SOURCES */}
      {activeTab === 'referentials' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveReferential}
            className="lg:col-span-6 p-5 rounded-3xl bg-[#FAF9FE] border border-[#6256D9]/15 space-y-3"
          >
            <h3 className="font-display font-bold text-base text-[#1E1B3A] inline-flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#6256D9]" /> Documenter un référentiel & version
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                value={refCode}
                onChange={(e) => setRefCode(e.target.value)}
                placeholder="Code (ex. AEFE-TN-2026)"
                className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-bold"
              />
              <input
                required
                value={refVersion}
                onChange={(e) => setRefVersion(e.target.value)}
                placeholder="Version (ex. v2.1)"
                className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-bold"
              />
            </div>
            <input
              required
              value={refTitle}
              onChange={(e) => setRefTitle(e.target.value)}
              placeholder="Intitulé du référentiel"
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-semibold"
            />
            <input
              required
              value={refSource}
              onChange={(e) => setRefSource(e.target.value)}
              placeholder="Source documentaire (ex. Repères annuels BOEN Cycle 2)"
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
            />
            <input
              value={refAuthority}
              onChange={(e) => setRefAuthority(e.target.value)}
              placeholder="Autorité émettrice (ex. Ministère de l’Éducation nationale)"
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
            />
            <input
              type="url"
              value={refSourceUrl}
              onChange={(e) => setRefSourceUrl(e.target.value)}
              placeholder="URL HTTPS officielle de la source"
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] font-semibold text-slate-600">Date de publication
                <input type="date" value={refPublishedAt} onChange={(e) => setRefPublishedAt(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"/>
              </label>
              <label className="text-[11px] font-semibold text-slate-600">Applicable à partir de
                <input value={refEffectiveFrom} onChange={(e) => setRefEffectiveFrom(e.target.value)} placeholder="2026-2027" className="mt-1 w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"/>
              </label>
              <label className="text-[11px] font-semibold text-slate-600">Applicable jusqu’à
                <input value={refEffectiveTo} onChange={(e) => setRefEffectiveTo(e.target.value)} placeholder="Laisser vide si en vigueur" className="mt-1 w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"/>
              </label>
              <label className="text-[11px] font-semibold text-slate-600">Version remplacée
                <input value={refSupersedesCode} onChange={(e) => setRefSupersedesCode(e.target.value)} placeholder="Code antérieur" className="mt-1 w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"/>
              </label>
            </div>
            {mode === 'admin' && <label className="block text-[11px] font-semibold text-slate-600">Statut de vérification humaine
              <select value={refVerificationStatus} onChange={(e) => setRefVerificationStatus(e.target.value as 'unverified' | 'source_verified' | 'pedagogically_reviewed')} className="mt-1 w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs">
                <option value="unverified">Non vérifié</option>
                <option value="source_verified">Source officielle vérifiée</option>
                <option value="pedagogically_reviewed">Revue pédagogique validée</option>
              </select>
            </label>}
            <textarea
              rows={3}
              value={refTunisia}
              onChange={(e) => setRefTunisia(e.target.value)}
              placeholder="Adaptations contexte Tunisie..."
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
            />
            <textarea
              rows={2}
              value={refDisclaimer}
              onChange={(e) => setRefDisclaimer(e.target.value)}
              placeholder="Notice de non-revendication d’homologation officielle..."
              className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full bg-[#6256D9] text-white text-xs font-bold cursor-pointer"
            >
              Enregistrer la version du référentiel
            </button>
          </form>

          <div className="lg:col-span-6 space-y-3">
            {data.referentials.map((r) => (
              <div
                key={r.code}
                className="p-5 rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/15 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#6256D9]">
                    {r.code} · {r.versionLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0E7C61]">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {r.schoolYear}
                  </span>
                </div>
                <p className="font-display font-bold text-sm text-[#1E1B3A]">{r.title}</p>
                <p className="text-xs text-[#1E1B3A]/75">
                  <strong>Source :</strong> {r.sourceReference}
                </p>
                <p className="text-xs text-[#1E1B3A]/65">
                  {r.sourceAuthority} · applicable {r.effectiveFromSchoolYear || r.schoolYear}{r.effectiveToSchoolYear ? ` à ${r.effectiveToSchoolYear}` : ' · en vigueur'}
                </p>
                <p className="text-xs text-[#6256D9]">
                  Vérification : {r.verificationStatus === 'pedagogically_reviewed' ? 'Revue pédagogique validée' : r.verificationStatus === 'source_verified' ? 'Source vérifiée' : 'Non vérifié'}
                  {r.verifiedAt ? ` · ${new Date(r.verifiedAt).toLocaleDateString()}` : ''}
                </p>
                {r.sourceUrl && <a href={r.sourceUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#6256D9] underline">Ouvrir la source officielle</a>}
                <p className="text-xs text-[#0E7C61]">
                  <strong>Adaptations Tunisie :</strong> {r.tunisiaAdaptationSummary}
                </p>
                <p className="text-[11px] text-[#1E1B3A]/65 italic">{r.nonOfficialDisclaimer}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5 : ADMINISTRATION DES BADGES & MISSIONS GAMIFICATION */}
      {activeTab === 'gamification' && gamifData && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={handleSaveAdminBadge}
              className="p-5 rounded-3xl bg-[#F5F3EC] border border-[#6256D9]/15 space-y-3"
            >
              <h3 className="font-display font-bold text-lg text-[#1E1B3A]">
                Créer / modifier un badge SAVIA
              </h3>
              <input
                value={gBadgeCode}
                onChange={(e) => setGBadgeCode(e.target.value)}
                placeholder="Code unique (ex. champion_lecture)"
                className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
              />
              <input
                required
                value={gBadgeTitle}
                onChange={(e) => setGBadgeTitle(e.target.value)}
                placeholder="Titre du badge"
                className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-semibold"
              />
              <textarea
                required
                rows={2}
                value={gBadgeDesc}
                onChange={(e) => setGBadgeDesc(e.target.value)}
                placeholder="Condition d’obtention et description..."
                className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1}
                  value={gBadgeTarget}
                  onChange={(e) => setGBadgeTarget(Number(e.target.value) || 1)}
                  placeholder="Seuil (ex. 25)"
                  className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
                />
                <input
                  type="number"
                  min={2}
                  max={50}
                  value={gBadgeStars}
                  onChange={(e) => setGBadgeStars(Number(e.target.value) || 10)}
                  placeholder="Étoiles bonus"
                  className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-[#6256D9] text-white text-xs font-bold cursor-pointer"
              >
                Enregistrer le badge
              </button>
            </form>

            <form
              onSubmit={handleSaveAdminMission}
              className="p-5 rounded-3xl bg-[#F5F3EC] border border-[#6256D9]/15 space-y-3"
            >
              <h3 className="font-display font-bold text-lg text-[#1E1B3A]">
                Créer / modifier une mission quotidienne
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={gMissionGrade}
                  onChange={(e) => setGMissionGrade(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-semibold"
                >
                  {['CP', 'CE1', 'CE2', 'CM1', 'CM2', 'ALL'].map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                <select
                  value={gMissionWorld}
                  onChange={(e) => setGMissionWorld(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-semibold"
                >
                  <option value="monde_des_mots">Monde des mots</option>
                  <option value="royaume_nombres">Royaume des nombres</option>
                  <option value="planete_decouverte">Planète découverte</option>
                  <option value="village_explorateurs">Village des explorateurs</option>
                  <option value="atelier_creatif">Atelier créatif</option>
                </select>
              </div>
              <input
                value={gMissionCode}
                onChange={(e) => setGMissionCode(e.target.value)}
                placeholder="Code mission (ex. mission_lecture_cp)"
                className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
              />
              <input
                required
                value={gMissionTitle}
                onChange={(e) => setGMissionTitle(e.target.value)}
                placeholder="Titre de la mission"
                className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs font-semibold"
              />
              <textarea
                required
                rows={2}
                value={gMissionDesc}
                onChange={(e) => setGMissionDesc(e.target.value)}
                placeholder="Description pédagogique pour l'élève..."
                className="w-full px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
              />
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={2}
                  max={30}
                  value={gMissionStars}
                  onChange={(e) => setGMissionStars(Number(e.target.value) || 8)}
                  className="w-28 px-3 py-2 rounded-xl border border-[#6256D9]/20 bg-white text-xs"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-[#46C7A5] text-[#1E1B3A] text-xs font-bold cursor-pointer"
                >
                  Enregistrer la mission
                </button>
              </div>
            </form>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-[#FAF9FE] border border-[#6256D9]/15 space-y-2">
              <p className="text-xs font-bold text-[#6256D9]">Badges configurés ({gamifData.badges.length})</p>
              {gamifData.badges.map((b) => (
                <div key={b.code} className="p-3 rounded-xl bg-white border border-[#6256D9]/10 text-xs">
                  <p className="font-bold text-[#1E1B3A]">{b.title} · +{b.rewardStars} ⭐</p>
                  <p className="text-[#1E1B3A]/70">{b.conditionType} ≥ {b.conditionValue}</p>
                </div>
              ))}
            </div>
            <div className="p-4 rounded-2xl bg-[#FAF9FE] border border-[#6256D9]/15 space-y-2">
              <p className="text-xs font-bold text-[#6256D9]">Missions actives ({gamifData.missions.length})</p>
              {gamifData.missions.map((m) => (
                <div key={m.code} className="p-3 rounded-xl bg-white border border-[#6256D9]/10 text-xs">
                  <p className="font-bold text-[#1E1B3A]">[{m.gradeCode}] {m.title}</p>
                  <p className="text-[#1E1B3A]/70">{m.worldKey} · +{m.rewardStars} ⭐</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
