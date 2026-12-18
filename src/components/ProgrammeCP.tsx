import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Compass,
  Globe,
  HeartHandshake,
  Languages,
  Lock,
  Palette,
  PlayCircle,
  Shield,
  Sparkles,
  Star,
  Target,
  Trophy,
} from 'lucide-react';
import {
  DAILY_MISSIONS_BY_GRADE,
  KIDS_BADGES,
  KIDS_COLLECTIONS,
  KIDS_TROPHIES,
  PRIMARY_PERIODS,
  PRIMARY_SUBJECTS,
  getLessonsForGrade,
  type KidsLesson,
  type PrimaryGradeCode,
  type PrimaryPeriodId,
  type PrimarySubjectId,
} from '../data/primaryKidsCatalog.ts';
import type { Locale } from '../i18n/translations.ts';
import type {
  AccountBundle,
  AppView,
  CompanionGender,
  LearningDomain,
  PedagogicalLesson,
  PedagogicalReferential,
  TrackingSummary,
} from '../types/savia.ts';
import { authFetch } from '../lib/firebase.ts';
import { SaviaLogo, SaviIllustration } from './SaviaBrand.tsx';
import { KidsLessonModal } from './KidsLessonModal.tsx';
import { PedagogicalLessonPlayer } from './PedagogicalLessonPlayer.tsx';
import { GamificationHub } from './GamificationHub.tsx';

export type CompanionMode = CompanionGender;

interface ProgrammeCPProps {
  gradeCode?: PrimaryGradeCode;
  onChangeGrade?: (grade: PrimaryGradeCode) => void;
  companionGender?: CompanionMode;
  onChangeCompanionGender?: (gender: CompanionMode) => void;
  studentDisplayName?: string;
  locale?: Locale;
  onChangeLocale?: (loc: Locale) => void;
  isAuthenticated?: boolean;
  account?: AccountBundle | null;
  onAccountUpdated?: (bundle: AccountBundle) => void;
  onNavigateHome?: () => void;
  onNavigateView?: (view: AppView) => void;
  onOpenBadges?: () => void;
  onOpenProfile?: () => void;
  onOpenParents?: () => void;
  onOpenTutorWithContext?: (
    gradeCode: string,
    subjectName: string,
    chapterTitle: string,
    summary?: string,
  ) => void;
  onRecordMistake?: (topic: string) => void;
  embedded?: boolean;
}

interface StoredKidsState {
  completedIds: string[];
  reinforceSkills: string[];
  recentSuccesses: Array<{ id: string; title: string; subjectId: PrimarySubjectId; stars: number }>;
  bonusStars: number;
}

const SUBJECT_ICON_MAP: Record<PrimarySubjectId, React.FC<{ className?: string }>> = {
  francais: BookOpen,
  maths: Calculator,
  qlm: Compass,
  emc: HeartHandshake,
  langues: Languages,
  arts: Palette,
};

function loadKidsState(gradeCode: PrimaryGradeCode, defaultCompleted: string[]): StoredKidsState {
  try {
    const raw = localStorage.getItem(`savia_kids_v2_${gradeCode}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredKidsState>;
      return {
        completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : defaultCompleted,
        reinforceSkills: Array.isArray(parsed.reinforceSkills) ? parsed.reinforceSkills : [],
        recentSuccesses: Array.isArray(parsed.recentSuccesses) ? parsed.recentSuccesses : [],
        bonusStars: typeof parsed.bonusStars === 'number' ? parsed.bonusStars : 0,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    completedIds: defaultCompleted,
    reinforceSkills: [],
    recentSuccesses: [],
    bonusStars: 0,
  };
}

export const ProgrammeCP: React.FC<ProgrammeCPProps> = ({
  gradeCode = 'CP',
  onChangeGrade,
  companionGender = 'girl',
  onChangeCompanionGender,
  studentDisplayName,
  locale = 'fr',
  onChangeLocale,
  isAuthenticated = false,
  onAccountUpdated,
  onNavigateHome,
  onNavigateView,
  onOpenBadges,
  onOpenProfile,
  onOpenParents,
  onOpenTutorWithContext,
  onRecordMistake,
  embedded = false,
}) => {
  const gradeLessons = useMemo(() => getLessonsForGrade(gradeCode), [gradeCode]);
  const defaultCompletedIds = useMemo(
    () => gradeLessons.filter((l) => l.defaultStatus === 'completed').map((l) => l.id),
    [gradeLessons],
  );

  const [kidsState, setKidsState] = useState<StoredKidsState>(() =>
    loadKidsState(gradeCode, defaultCompletedIds),
  );
  const [selectedSubject, setSelectedSubject] = useState<PrimarySubjectId | 'all'>('all');
  const [selectedPeriod, setSelectedPeriod] = useState<PrimaryPeriodId | 'all'>('all');
  const [activeLesson, setActiveLesson] = useState<KidsLesson | null>(null);
  const [rewardTab, setRewardTab] = useState<'stars' | 'badges' | 'trophies' | 'collections'>('stars');

  // Phase 2 Pedagogical Engine State (DB-backed)
  const [engineReferentials, setEngineReferentials] = useState<PedagogicalReferential[]>([]);
  const [engineDomains, setEngineDomains] = useState<LearningDomain[]>([]);
  const [engineLessons, setEngineLessons] = useState<PedagogicalLesson[]>([]);
  const [activeEngineLesson, setActiveEngineLesson] = useState<PedagogicalLesson | null>(null);
  const [engineDomainSubjectFilter, setEngineDomainSubjectFilter] = useState<'all' | 'francais' | 'maths' | 'qlm'>('all');
  const [showReferentialDetails, setShowReferentialDetails] = useState(false);
  const [trackingSummary, setTrackingSummary] = useState<TrackingSummary | null>(null);
  const [gamificationRefreshKey, setGamificationRefreshKey] = useState(0);

  useEffect(() => {
    setKidsState(loadKidsState(gradeCode, defaultCompletedIds));
    setSelectedSubject('all');
    setSelectedPeriod('all');

    let cancelled = false;
    fetch(`/api/pedagogy/catalog?gradeCode=${encodeURIComponent(gradeCode)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setEngineReferentials(Array.isArray(data.referentials) ? data.referentials : []);
          setEngineDomains(Array.isArray(data.domains) ? data.domains : []);
          setEngineLessons(Array.isArray(data.lessons) ? data.lessons : []);
        }
      })
      .catch(() => {
        // Resilient fallback
      });

    if (isAuthenticated) {
      authFetch(`/api/pedagogy/tracking?gradeCode=${encodeURIComponent(gradeCode)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((tr) => {
          if (!cancelled && tr) setTrackingSummary(tr);
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [gradeCode, defaultCompletedIds, isAuthenticated]);

  const persistState = (next: StoredKidsState) => {
    setKidsState(next);
    try {
      localStorage.setItem(`savia_kids_v2_${gradeCode}`, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const companionName = companionGender === 'girl' ? 'Savia' : 'Savi';
  const greetingName =
    studentDisplayName?.trim().split(' ')[0] || (companionGender === 'girl' ? 'Selima' : 'Youssef');
  const dailyMissions = DAILY_MISSIONS_BY_GRADE[gradeCode] || DAILY_MISSIONS_BY_GRADE.CP;

  // Dynamic computations (zero hardcoded fake counters)
  const completedLessons = useMemo(
    () => gradeLessons.filter((l) => kidsState.completedIds.includes(l.id)),
    [gradeLessons, kidsState.completedIds],
  );
  const totalStars = useMemo(() => {
    const lessonStars = completedLessons.reduce((acc, l) => acc + l.rewardStars, 0);
    return lessonStars + kidsState.bonusStars;
  }, [completedLessons, kidsState.bonusStars]);

  const progressPercent = Math.round(
    (completedLessons.length / Math.max(1, gradeLessons.length)) * 100,
  );
  const completedMissionsCount = dailyMissions.filter((m) =>
    kidsState.completedIds.includes(m.lessonId),
  ).length;

  const acquiredSkills = completedLessons.map((l) => l.skillTitle);
  const unlockedBadges = KIDS_BADGES.filter((b) => completedLessons.length >= b.requirementCount);
  const unlockedCollections = completedLessons.map((l) => l.collectionCardId);

  const nextLesson =
    gradeLessons.find((l) => !kidsState.completedIds.includes(l.id)) || gradeLessons[0];

  const handleCompleteLesson = async (lesson: KidsLesson) => {
    const alreadyDone = kidsState.completedIds.includes(lesson.id);
    const nextCompleted = alreadyDone
      ? kidsState.completedIds
      : [...kidsState.completedIds, lesson.id];

    const nextRecent = [
      { id: lesson.id, title: lesson.title, subjectId: lesson.subjectId, stars: lesson.rewardStars },
      ...kidsState.recentSuccesses.filter((r) => r.id !== lesson.id),
    ].slice(0, 4);

    // Clear resolved skill from reinforceSkills if completed cleanly
    const nextReinforce = kidsState.reinforceSkills.filter((sk) => sk !== lesson.skillTitle);

    persistState({
      completedIds: nextCompleted,
      reinforceSkills: nextReinforce,
      recentSuccesses: nextRecent,
      bonusStars: kidsState.bonusStars + (alreadyDone ? 2 : 0),
    });

    if (isAuthenticated) {
      try {
        const res = await authFetch('/api/learning/attempt', {
          method: 'POST',
          body: JSON.stringify({
            chapterSlug: `kids-${lesson.gradeCode.toLowerCase()}-${lesson.subjectId}`,
            competencyCode: lesson.skillCode,
            competencyTitle: lesson.skillTitle,
            isCorrect: true,
            xpEarned: lesson.rewardXp,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.bundle && onAccountUpdated) {
            onAccountUpdated(data.bundle);
          }
        }
        await authFetch('/api/gamification/event', {
          method: 'POST',
          body: JSON.stringify({
            eventKey: `kids-lesson-${lesson.id}`,
            reasonType: alreadyDone ? 'progress' : 'comprehension',
            subjectCode: lesson.subjectId,
            gradeCode: lesson.gradeCode,
            label: `Notion comprise : ${lesson.title}`,
            stepsCompleted: 1,
          }),
        });
        setGamificationRefreshKey((k) => k + 1);
      } catch {
        // Resilient fallback if offline
      }
    }
  };

  const handleLessonMistake = (skillTitle: string) => {
    onRecordMistake?.(skillTitle);
    if (!kidsState.reinforceSkills.includes(skillTitle)) {
      persistState({
        ...kidsState,
        reinforceSkills: [skillTitle, ...kidsState.reinforceSkills].slice(0, 5),
      });
    }
    if (isAuthenticated) {
      authFetch('/api/gamification/event', {
        method: 'POST',
        body: JSON.stringify({
          eventKey: `kids-effort-${gradeCode}-${skillTitle.slice(0, 24)}-${new Date().toISOString().slice(0, 13)}`,
          reasonType: 'effort',
          subjectCode: selectedSubject === 'all' ? 'francais' : selectedSubject,
          gradeCode,
          label: `Effort & persévérance : ${skillTitle}`,
          stepsCompleted: 1,
        }),
      })
        .then(() => setGamificationRefreshKey((k) => k + 1))
        .catch(() => {});
    }
  };

  const visibleLessons = useMemo(
    () =>
      gradeLessons.filter(
        (l) =>
          (selectedSubject === 'all' || l.subjectId === selectedSubject) &&
          (selectedPeriod === 'all' || l.periodId === selectedPeriod),
      ),
    [gradeLessons, selectedSubject, selectedPeriod],
  );

  const openLessonById = (lessonId: string) => {
    const found = gradeLessons.find((l) => l.id === lessonId);
    if (found) setActiveLesson(found);
  };

  const cycleGrades: PrimaryGradeCode[] = ['CP', 'CE1', 'CE2', 'CM1', 'CM2'];

  return (
    <div className={embedded ? 'space-y-8' : 'min-h-screen bg-[#F5F3EC] text-[#1E1B3A]'}>
      {/* STANDALONE HEADER FOR SAVIA KIDS V2 */}
      {!embedded && (
        <header className="sticky top-0 z-40 bg-[#F5F3EC]/95 backdrop-blur-sm border-b border-[#6256D9]/15">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => (onNavigateHome ? onNavigateHome() : onNavigateView?.('landing'))}
              className="whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Accueil SAVIA"
            >
              <SaviaLogo size="md" showMiniSavi />
            </button>

            <nav className="hidden lg:flex items-center gap-5 text-sm font-bold text-[#1E1B3A]/80">
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('kids-adventure');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                  else onNavigateView?.('curriculum');
                }}
                className="hover:text-[#6256D9] whitespace-nowrap cursor-pointer"
              >
                Mon parcours
              </button>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('kids-subjects');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                  else onNavigateView?.('subjects');
                }}
                className="hover:text-[#6256D9] whitespace-nowrap cursor-pointer"
              >
                Matières
              </button>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('kids-missions');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="text-[#6256D9] whitespace-nowrap cursor-pointer"
              >
                Défis
              </button>
              <button
                type="button"
                onClick={() => onNavigateView?.('exams')}
                className="hover:text-[#6256D9] whitespace-nowrap cursor-pointer"
              >
                Examens
              </button>
              <button
                type="button"
                onClick={() => (onOpenProfile ? onOpenProfile() : onNavigateView?.('student'))}
                className="hover:text-[#6256D9] whitespace-nowrap cursor-pointer"
              >
                Mon espace
              </button>
            </nav>

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              {onChangeCompanionGender && (
                <div className="hidden sm:inline-flex items-center gap-1 p-1 rounded-full bg-white border border-[#6256D9]/20">
                  <button
                    type="button"
                    onClick={() => onChangeCompanionGender('boy')}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                      companionGender === 'boy'
                        ? 'bg-[#6256D9] text-white'
                        : 'text-[#1E1B3A]/75 hover:text-[#1E1B3A]'
                    }`}
                  >
                    <img
                      src="/assets/savi/savi_avatar_hd.png"
                      alt="Savi"
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 rounded-full object-cover"
                    />
                    <span>Savi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeCompanionGender('girl')}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                      companionGender === 'girl'
                        ? 'bg-[#FF7185] text-white'
                        : 'text-[#1E1B3A]/75 hover:text-[#1E1B3A]'
                    }`}
                  >
                    <img
                      src="/assets/savi/savia_girl_avatar_hd.png"
                      alt="Savia"
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 rounded-full object-cover"
                    />
                    <span>Savia</span>
                  </button>
                </div>
              )}

              {onChangeLocale && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeLocale(locale === 'fr' ? 'en' : locale === 'en' ? 'ar' : 'fr')
                  }
                  aria-label="Changer de langue"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white border border-[#6256D9]/20 text-xs font-bold text-[#1E1B3A] cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5 text-[#6256D9]" />
                  {locale.toUpperCase()}
                </button>
              )}

              <button
                type="button"
                onClick={() => (onOpenParents ? onOpenParents() : onNavigateView?.('parent'))}
                className="px-3.5 py-2 rounded-full bg-white border border-[#6256D9]/25 hover:border-[#6256D9] text-xs font-bold text-[#1E1B3A] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5 text-[#46C7A5]" />
                <span>Parents</span>
              </button>
            </div>
          </div>
        </header>
      )}

      <div className={embedded ? 'space-y-8' : 'max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10'}>
        {/* OPTIONAL PRIMARY GRADE SWITCHER WHEN IN STANDALONE KIDS MODE */}
        {!embedded && onChangeGrade && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-full bg-white border border-[#6256D9]/15 shadow-sm">
              {cycleGrades.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => onChangeGrade(g)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    g === gradeCode
                      ? 'bg-[#6256D9] text-white'
                      : 'text-[#1E1B3A]/75 hover:bg-[#EFEBFD]'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
            <span className="text-xs font-bold text-[#6256D9]">
              SAVIA Kids · {gradeCode} · {totalStars} ⭐ · {progressPercent}% du parcours
            </span>
          </div>
        )}

        {/* 1. ZONE DE BIENVENUE */}
        <section className="rounded-[32px] bg-white border-2 border-[#6256D9]/15 shadow-sm p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#6256D9]">
              <Sparkles className="w-4 h-4 text-[#FFB84D]" />
              <span>SAVIA Kids · Niveau {gradeCode}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#0E7C61]">
                {companionName} est à tes côtés
              </span>
            </div>

            <h1 className="font-display font-bold text-[clamp(1.85rem,3.2vw,2.85rem)] leading-[1.12] text-[#1E1B3A]">
              Bonjour {greetingName} ! {companionGender === 'girl' ? 'Prête' : 'Prêt'} pour une nouvelle aventure ?
            </h1>

            <p className="text-base sm:text-lg text-[#1E1B3A]/80 leading-relaxed max-w-xl">
              Chaque jour, tu explores une notion en 7 petites étapes avec Savi et Savia, tu gagnes des étoiles et tu collectionnes tes cartes découvertes — sans stress ni chronomètre.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={() => nextLesson && setActiveLesson(nextLesson)}
                className="min-h-[46px] px-7 py-3 rounded-full bg-[#6256D9] hover:bg-[#5145c7] text-white font-display font-bold text-base shadow-sm inline-flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
              >
                <PlayCircle className="w-5 h-5 text-[#FFB84D]" />
                <span>Continuer mon aventure</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (onOpenTutorWithContext) {
                    onOpenTutorWithContext(
                      gradeCode,
                      'Programme Primaire',
                      nextLesson?.title || `Aventure ${gradeCode}`,
                      nextLesson?.discoveryText,
                    );
                  } else {
                    onNavigateView?.('student');
                  }
                }}
                className="min-h-[46px] px-6 py-3 rounded-full bg-[#EFEBFD] hover:bg-[#e1dafc] border border-[#6256D9]/25 text-[#6256D9] font-display font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#FFB84D]" />
                <span>Demander à {companionName} IA</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative rounded-[28px] overflow-hidden bg-gradient-to-br from-[#EFEBFD] via-[#FFF5DF] to-[#E8F9F3] border border-[#6256D9]/15 p-3">
              <img
                src="/src/assets/images/savi_savia_duo_hd_1797539604364.jpg"
                alt="Savi et Savia, tes compagnons d'apprentissage SAVIA Kids"
                referrerPolicy="no-referrer"
                className="w-full h-60 sm:h-72 object-cover rounded-[22px]"
              />
              <div className="mt-3 px-3 py-2 rounded-2xl bg-white/95 border border-[#6256D9]/15 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <SaviIllustration mood="encouraging" size={38} companion={companionGender} />
                  <p className="text-xs font-bold text-[#1E1B3A] truncate">
                    {companionGender === 'girl'
                      ? 'Savia : « On découvre un défi ensemble ? »'
                      : 'Savi : « Prêt à gagner de nouvelles étoiles ? »'}
                  </p>
                </div>
                <span className="font-mono-num text-xs font-bold text-[#B56900] bg-[#FFF5DF] px-2.5 py-1 rounded-full shrink-0">
                  {totalStars} ⭐
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. MISSIONS DU JOUR (3 CARTES ILLUSTRÉES) */}
        <section id="kids-missions" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-[#6256D9]">Tes 3 défis quotidiens · {gradeCode}</p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#1E1B3A]">
                Missions du jour
              </h2>
            </div>
            <span className="text-xs font-bold text-[#0E7C61]">
              {completedMissionsCount} / 3 missions accomplies aujourd’hui
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {dailyMissions.map((mission) => {
              const subj = PRIMARY_SUBJECTS.find((s) => s.id === mission.subjectId) || PRIMARY_SUBJECTS[0];
              const Icon = SUBJECT_ICON_MAP[mission.subjectId] || BookOpen;
              const isDone = kidsState.completedIds.includes(mission.lessonId);

              return (
                <article
                  key={mission.id}
                  className={`rounded-3xl bg-white border-2 ${
                    isDone ? 'border-[#46C7A5]' : 'border-[#6256D9]/15 hover:border-[#6256D9]'
                  } shadow-sm p-6 flex flex-col justify-between gap-4 transition-colors`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: subj.accentColor }}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      {isDone ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E8F9F3] text-[#0E7C61] text-xs font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Terminée
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-[#6256D9]">{mission.difficulty}</span>
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-bold text-[#6256D9]">{mission.orderLabel}</p>
                      <h3 className="font-display font-bold text-lg text-[#1E1B3A] mt-0.5">
                        {mission.title}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#1E1B3A]/75 font-semibold">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#6256D9]" />
                        {mission.duration}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Niveau : {mission.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#B56900] font-bold">{mission.rewardLabel}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openLessonById(mission.lessonId)}
                    className={`w-full min-h-[44px] py-2.5 px-4 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      isDone
                        ? 'bg-[#E8F9F3] text-[#0E7C61] hover:bg-[#d5f4e9]'
                        : 'bg-[#6256D9] hover:bg-[#5145c7] text-white'
                    }`}
                  >
                    <span>{isDone ? 'Rejouer la mission' : 'Démarrer la mission'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        {/* 3. MON AVENTURE — CARTE PÉDAGOGIQUE DES 5 PÉRIODES SCOLAIRES */}
        <section id="kids-adventure" className="rounded-[32px] bg-white border border-[#6256D9]/15 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-[#6256D9]">Carte pédagogique interactive · 5 périodes</p>
              <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                Mon aventure {gradeCode}
              </h2>
              <p className="text-sm text-[#1E1B3A]/75 mt-1">
                Choisis une période scolaire pour voir ses chapitres et lancer n’importe quelle activité sans blocage inutile.
              </p>
            </div>
            {selectedPeriod !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedPeriod('all')}
                className="px-4 py-2 rounded-full bg-[#EFEBFD] text-[#6256D9] text-xs font-bold self-start cursor-pointer"
              >
                Voir les 5 périodes
              </button>
            )}
          </div>

          {/* 5 Interactive Step Nodes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {PRIMARY_PERIODS.map((p, idx) => {
              const pLessons = gradeLessons.filter((l) => l.periodId === p.id);
              const pCompleted = pLessons.filter((l) => kidsState.completedIds.includes(l.id)).length;
              const allDone = pLessons.length > 0 && pCompleted === pLessons.length;
              const inProgress = pCompleted > 0 && !allDone;
              const isSelected = selectedPeriod === p.id;
              const visualLockedLook = !allDone && !inProgress && idx >= 3;

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPeriod((cur) => (cur === p.id ? 'all' : p.id))}
                  className={`text-left p-4 rounded-3xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'border-[#6256D9] bg-[#EFEBFD]'
                      : allDone
                        ? 'border-[#46C7A5] bg-[#E8F9F3]'
                        : inProgress
                          ? 'border-[#FFB84D] bg-[#FFF5DF]'
                          : 'border-[#6256D9]/15 bg-[#F5F3EC] hover:border-[#6256D9]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-xs text-[#6256D9]">
                      {p.shortLabel}
                    </span>
                    {allDone ? (
                      <CheckCircle2 className="w-4 h-4 text-[#0E7C61]" />
                    ) : inProgress ? (
                      <Sparkles className="w-4 h-4 text-[#D97706]" />
                    ) : visualLockedLook ? (
                      <Lock className="w-4 h-4 text-[#1E1B3A]/45" aria-label="Période à venir (ouverte à l'exploration)" />
                    ) : (
                      <Target className="w-4 h-4 text-[#6256D9]" />
                    )}
                  </div>

                  <div>
                    <p className="font-display font-bold text-sm text-[#1E1B3A]">{p.label}</p>
                    <p className="text-[11px] text-[#1E1B3A]/70 mt-0.5">{p.subtitle}</p>
                  </div>

                  <div className="text-[11px] font-bold text-[#1E1B3A]/75">
                    {pCompleted} / {pLessons.length} validée(s) ·{' '}
                    <span className="text-[#6256D9]">
                      {allDone ? 'Terminée' : inProgress ? 'En cours' : 'Accès libre'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Lessons / Activities List */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#1E1B3A]/70">
                {visibleLessons.length} chapitre(s) & activité(s) interactive(s) en 7 étapes
              </p>
              {(selectedSubject !== 'all' || selectedPeriod !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSubject('all');
                    setSelectedPeriod('all');
                  }}
                  className="text-xs font-bold text-[#6256D9] hover:underline cursor-pointer"
                >
                  Réinitialiser les filtres
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleLessons.map((lesson) => {
                const subj = PRIMARY_SUBJECTS.find((s) => s.id === lesson.subjectId) || PRIMARY_SUBJECTS[0];
                const isDone = kidsState.completedIds.includes(lesson.id);

                return (
                  <article
                    key={lesson.id}
                    className={`p-5 rounded-3xl border flex flex-col justify-between gap-4 ${
                      isDone
                        ? 'bg-[#E8F9F3]/60 border-[#46C7A5]/45'
                        : 'bg-[#F5F3EC] border-[#6256D9]/15'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span style={{ color: subj.accentColor }}>
                          {subj.label} · {lesson.periodId}
                        </span>
                        <span className="text-[#1E1B3A]/60">{lesson.duration}</span>
                      </div>
                      <h3 className="font-display font-bold text-base text-[#1E1B3A] leading-snug">
                        {lesson.title}
                      </h3>
                      <p className="text-xs text-[#1E1B3A]/75 line-clamp-2">
                        {lesson.discoveryText}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1E1B3A]/10">
                      <span className="text-xs font-bold text-[#B56900]">
                        +{lesson.rewardStars} ⭐
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveLesson(lesson)}
                        className="px-4 py-2 min-h-[40px] rounded-full bg-[#6256D9] hover:bg-[#5145c7] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>{isDone ? 'Revoir' : 'Explorer (7 étapes)'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. MES MATIÈRES (6 CARTES MATIÈRES ILLUSTRÉES) */}
        <section id="kids-subjects" className="space-y-4">
          <div>
            <p className="text-xs font-bold text-[#6256D9]">6 disciplines complètes du primaire</p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#1E1B3A]">
              Mes matières
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {PRIMARY_SUBJECTS.map((subj) => {
              const Icon = SUBJECT_ICON_MAP[subj.id] || BookOpen;
              const subjLessons = gradeLessons.filter((l) => l.subjectId === subj.id);
              const subjCompleted = subjLessons.filter((l) =>
                kidsState.completedIds.includes(l.id),
              ).length;
              const isActive = selectedSubject === subj.id;

              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => {
                    setSelectedSubject((cur) => (cur === subj.id ? 'all' : subj.id));
                    const advEl = document.getElementById('kids-adventure');
                    if (advEl) advEl.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={`text-left p-6 rounded-3xl border-2 ${subj.softBg} ${
                    isActive ? 'border-[#6256D9] ring-2 ring-[#6256D9]/20' : subj.borderClass
                  } shadow-sm flex flex-col justify-between gap-4 transition-transform hover:-translate-y-0.5 cursor-pointer`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: subj.accentColor }}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-bold text-[#1E1B3A]/70">
                      {subjCompleted} / {subjLessons.length} fait(s)
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display font-bold text-xl text-[#1E1B3A]">{subj.label}</h3>
                    <p className="text-xs text-[#1E1B3A]/75 mt-1">{subj.shortDesc}</p>
                    <p className="text-xs font-semibold text-[#6256D9] mt-2.5">
                      {companionGender === 'girl' ? subj.saviaTip : subj.saviTip}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4B. MOTEUR PÉDAGOGIQUE PHASE 2 — RÉFÉRENTIEL AEFE-TUNISIE & 20 DOMAINES STRUCTURÉS */}
        <section id="kids-engine" className="rounded-[32px] bg-white border-2 border-[#6256D9]/20 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[#6256D9]">
                Moteur pédagogique SAVIA · 10 rubriques obligatoires & 9 formats d’exercices
              </p>
              <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                {engineDomains.length > 0
                  ? `Domaines officiels structurés · ${gradeCode} (${engineDomains.length} domaines)`
                  : `Référentiel pédagogique structuré (${gradeCode})`}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setShowReferentialDetails((v) => !v)}
              className="px-4 py-2 rounded-full bg-[#EFEBFD] hover:bg-[#e1dafc] text-[#6256D9] text-xs font-bold self-start cursor-pointer"
            >
              {showReferentialDetails
                ? 'Masquer sources & adaptations Tunisie'
                : 'Sources, version & adaptations Tunisie'}
            </button>
          </div>

          {showReferentialDetails && engineReferentials.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5 rounded-3xl bg-[#F5F3EC] border border-[#6256D9]/15">
              {engineReferentials.map((ref) => (
                <div key={ref.code} className="p-4 rounded-2xl bg-white border border-[#6256D9]/15 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#6256D9]">
                    <span>{ref.code}</span>
                    <span>{ref.versionLabel} · {ref.schoolYear}</span>
                  </div>
                  <p className="font-display font-bold text-sm text-[#1E1B3A]">{ref.title}</p>
                  <p className="text-xs text-[#1E1B3A]/75">
                    <strong>Source documentée :</strong> {ref.sourceReference}
                  </p>
                  <p className="text-xs text-[#0E7C61] font-semibold">
                    <strong>Adaptations Tunisie :</strong> {ref.tunisiaAdaptationSummary}
                  </p>
                  <p className="text-[11px] text-[#1E1B3A]/65 italic">{ref.nonOfficialDisclaimer}</p>
                </div>
              ))}
            </div>
          )}

          {engineDomains.length === 0 ? (
            <div className="p-5 rounded-2xl bg-[#F5F3EC] text-sm text-[#1E1B3A]/75">
              Les 20 domaines complets sont prêts sur le niveau <strong>CP</strong> (7 Français, 7 Mathématiques, 6 Questionner le monde). D’autres niveaux peuvent être ajoutés depuis le Studio Pédagogique Admin sans modifier le code.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: `Tous les domaines (${engineDomains.length})` },
                    { id: 'francais', label: 'Français (7)' },
                    { id: 'maths', label: 'Mathématiques (7)' },
                    { id: 'qlm', label: 'Questionner le monde (6)' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setEngineDomainSubjectFilter(f.id)}
                    className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                      engineDomainSubjectFilter === f.id
                        ? 'bg-[#6256D9] text-white'
                        : 'bg-[#F5F3EC] text-[#1E1B3A]/80 hover:bg-[#EFEBFD]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {engineDomains
                  .filter(
                    (d) =>
                      engineDomainSubjectFilter === 'all' ||
                      d.subjectCode === engineDomainSubjectFilter,
                  )
                  .map((dom) => {
                    const matchedLesson = engineLessons.find(
                      (l) => l.domainCode === dom.code && !l.isRemediation,
                    );
                    const exCount = matchedLesson?.exercises?.length ?? 0;

                    return (
                      <article
                        key={dom.code}
                        className="p-5 rounded-3xl bg-[#FAF9FE] border border-[#6256D9]/15 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#6256D9]">
                            <span>{dom.subjectLabel} · {dom.periodCode}</span>
                            <span className="font-mono-num text-[#0E7C61]">10 rubriques · {exCount} ex.</span>
                          </div>
                          <h3 className="font-display font-bold text-base text-[#1E1B3A]">
                            {dom.title}
                          </h3>
                          <p className="text-xs text-[#1E1B3A]/75 leading-relaxed">
                            {dom.description}
                          </p>
                        </div>

                        {matchedLesson && (
                          <button
                            type="button"
                            onClick={() => setActiveEngineLesson(matchedLesson)}
                            className="w-full min-h-[42px] px-4 py-2 rounded-full bg-[#6256D9] hover:bg-[#5145c7] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <span>Ouvrir la leçon (10 rubriques)</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </article>
                    );
                  })}
              </div>
            </>
          )}
        </section>

        {/* 4C. PHASE 4 : UNIVERS SAVIA (5 MONDES, CARTE D'AVENTURE, ÉTOILES, BADGES & PERSONNALISATION) */}
        <GamificationHub
          gradeCode={gradeCode}
          companionGender={companionGender}
          isAuthenticated={isAuthenticated}
          completedLessonIds={kidsState.completedIds}
          gradeLessons={gradeLessons}
          engineLessons={engineLessons}
          refreshKey={gamificationRefreshKey}
          onOpenKidsLesson={(lesson) => setActiveLesson(lesson)}
          onOpenEngineLesson={(lesson) => setActiveEngineLesson(lesson)}
        />

        {/* 5. PROGRESSION & RÉCOMPENSES */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Progression & Compétences */}
          <div className="lg:col-span-6 rounded-[32px] bg-white border border-[#6256D9]/15 shadow-sm p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#6256D9]">Suivi personnel</p>
                <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                  Ma progression ({gradeCode})
                </h2>
              </div>
              <span className="font-display font-bold text-2xl text-[#46C7A5] font-mono-num">
                {progressPercent}%
              </span>
            </div>

            <div className="w-full h-3.5 rounded-full bg-[#F5F3EC] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#6256D9] to-[#46C7A5] transition-all duration-300"
                style={{ width: `${Math.max(progressPercent, 6)}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-[#E8F9F3] border border-[#46C7A5]/35">
                <p className="text-xs font-bold text-[#0E7C61]">Compétences acquises</p>
                <p className="font-display font-bold text-2xl text-[#1E1B3A] font-mono-num mt-1">
                  {acquiredSkills.length}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#FFF5DF] border border-[#FFB84D]/45">
                <p className="text-xs font-bold text-[#B56900]">Missions du jour</p>
                <p className="font-display font-bold text-2xl text-[#1E1B3A] font-mono-num mt-1">
                  {completedMissionsCount} / 3
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-xs font-bold text-[#0E7C61] mb-1.5">
                  Compétences maîtrisées ({trackingSummary ? trackingSummary.mastered.length : acquiredSkills.length})
                </p>
                {trackingSummary && trackingSummary.mastered.length > 0 ? (
                  <ul className="space-y-1.5">
                    {trackingSummary.mastered.slice(0, 4).map((sk) => (
                      <li
                        key={sk.id}
                        className="text-xs font-semibold text-[#1E1B3A] flex items-center justify-between gap-2"
                      >
                        <span className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#46C7A5] shrink-0" />
                          <span>{sk.competencyTitle}</span>
                        </span>
                        <span className="font-mono-num font-bold text-[#0E7C61]">{sk.masteryScore}%</span>
                      </li>
                    ))}
                  </ul>
                ) : acquiredSkills.length === 0 ? (
                  <p className="text-xs text-[#1E1B3A]/65">
                    Complète ta première activité pour débloquer ta première compétence !
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {acquiredSkills.slice(0, 3).map((sk) => (
                      <li
                        key={sk}
                        className="text-xs font-semibold text-[#1E1B3A] flex items-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#46C7A5] shrink-0" />
                        <span>{sk}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {trackingSummary && trackingSummary.inProgress.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-[#6256D9] mb-1.5">
                    En cours d’acquisition ({trackingSummary.inProgress.length})
                  </p>
                  <ul className="space-y-1.5">
                    {trackingSummary.inProgress.slice(0, 3).map((sk) => (
                      <li
                        key={sk.id}
                        className="text-xs font-semibold text-[#1E1B3A] bg-[#EFEBFD] px-3 py-2 rounded-xl flex items-center justify-between"
                      >
                        <span>{sk.competencyTitle}</span>
                        <span className="font-mono-num font-bold text-[#6256D9]">{sk.masteryScore}%</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <p className="text-xs font-bold text-[#FF7185] mb-1.5">
                  Difficultés récurrentes & notions à réviser
                </p>
                {(trackingSummary?.recurringDifficulties?.length ?? 0) > 0 ||
                (trackingSummary?.toReview?.length ?? 0) > 0 ? (
                  <div className="space-y-2">
                    <ul className="space-y-1.5">
                      {(trackingSummary?.recurringDifficulties || []).slice(0, 3).map((sk) => (
                        <li
                          key={`diff-${sk.id}`}
                          className="text-xs font-semibold text-[#1E1B3A] bg-[#FFEBEF] px-3 py-2 rounded-xl border border-[#FF7185]/35"
                        >
                          À consolider : {sk.competencyTitle} ({sk.masteryScore}%)
                        </li>
                      ))}
                      {(trackingSummary?.toReview || []).slice(0, 2).map((sk) => (
                        <li
                          key={`rev-${sk.id}`}
                          className="text-xs font-semibold text-[#1E1B3A] bg-[#FFF5DF] px-3 py-2 rounded-xl border border-[#FFB84D]/40"
                        >
                          À réviser avec {companionName} : {sk.competencyTitle}
                        </li>
                      ))}
                    </ul>
                    {trackingSummary?.remediationLessons?.[0] && (
                      <button
                        type="button"
                        onClick={() => setActiveEngineLesson(trackingSummary.remediationLessons[0])}
                        className="px-4 py-2 rounded-full bg-[#FF7185] hover:bg-[#eb5b70] text-white text-xs font-bold cursor-pointer"
                      >
                        Lancer la remédiation automatique : {trackingSummary.remediationLessons[0].lessonTitle}
                      </button>
                    )}
                  </div>
                ) : kidsState.reinforceSkills.length === 0 ? (
                  <p className="text-xs text-[#1E1B3A]/65">
                    Aucune notion en difficulté détectée pour le moment — continue à ton rythme !
                  </p>
                ) : (
                  <div className="space-y-2">
                    <ul className="space-y-1.5">
                      {kidsState.reinforceSkills.map((sk) => (
                        <li
                          key={sk}
                          className="text-xs font-semibold text-[#1E1B3A] bg-[#FFEBEF] px-3 py-2 rounded-xl border border-[#FF7185]/35"
                        >
                          À revoir avec {companionName} : {sk}
                        </li>
                      ))}
                    </ul>
                    {engineLessons.find((l) => l.isRemediation) && (
                      <button
                        type="button"
                        onClick={() => {
                          const rem = engineLessons.find((l) => l.isRemediation);
                          if (rem) setActiveEngineLesson(rem);
                        }}
                        className="px-4 py-2 rounded-full bg-[#FF7185] text-white text-xs font-bold cursor-pointer"
                      >
                        Ouvrir l’atelier de remédiation ciblée
                      </button>
                    )}
                  </div>
                )}
              </div>

              {kidsState.recentSuccesses.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-[#6256D9] mb-1.5">Dernières réussites</p>
                  <div className="space-y-1.5">
                    {kidsState.recentSuccesses.map((r) => (
                      <div
                        key={r.id}
                        className="px-3 py-2 rounded-xl bg-[#F5F3EC] text-xs font-semibold flex items-center justify-between"
                      >
                        <span>{r.title}</span>
                        <span className="font-bold text-[#B56900]">+{r.stars} ⭐</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Récompenses: Étoiles, Badges, Trophées, Collections */}
          <div className="lg:col-span-6 rounded-[32px] bg-white border border-[#6256D9]/15 shadow-sm p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#6256D9]">Coffre aux trésors</p>
                <h2 className="font-display font-bold text-2xl text-[#1E1B3A]">
                  Récompenses & Collections
                </h2>
              </div>
              {onOpenBadges && (
                <button
                  type="button"
                  onClick={onOpenBadges}
                  className="text-xs font-bold text-[#6256D9] hover:underline cursor-pointer"
                >
                  Mon espace complet →
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'stars', label: `Étoiles (${totalStars})` },
                  { id: 'badges', label: `Badges (${unlockedBadges.length}/${KIDS_BADGES.length})` },
                  { id: 'trophies', label: 'Trophées' },
                  { id: 'collections', label: `Collections (${unlockedCollections.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRewardTab(tab.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                    rewardTab === tab.id
                      ? 'bg-[#6256D9] text-white'
                      : 'bg-[#F5F3EC] text-[#1E1B3A]/80 hover:bg-[#EFEBFD]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {rewardTab === 'stars' && (
              <div className="p-5 rounded-3xl bg-gradient-to-br from-[#FFF5DF] to-[#FFE8B3] border border-[#FFB84D]/50 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#B56900]">Total cumulé ({gradeCode})</p>
                    <p className="font-display font-bold text-3xl text-[#1E1B3A] font-mono-num">
                      {totalStars} ⭐
                    </p>
                  </div>
                  <Star className="w-10 h-10 text-[#FFB84D] fill-[#FFB84D]" />
                </div>
                <p className="text-xs text-[#1E1B3A]/80 leading-relaxed">
                  Chaque leçon terminée et chaque essai te rapprochent du palier suivant. Pas de classement compétitif : tu progresses à ton rythme !
                </p>
              </div>
            )}

            {rewardTab === 'badges' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {KIDS_BADGES.map((b) => {
                  const unlocked = completedLessons.length >= b.requirementCount;
                  return (
                    <div
                      key={b.id}
                      className={`p-4 rounded-2xl border ${
                        unlocked
                          ? 'bg-[#E8F9F3] border-[#46C7A5]'
                          : 'bg-[#F5F3EC] border-[#1E1B3A]/10 opacity-70'
                      }`}
                    >
                      <Award className="w-5 h-5 text-[#FFB84D] mb-1.5" />
                      <p className="font-display font-bold text-sm text-[#1E1B3A]">{b.title}</p>
                      <p className="text-[11px] text-[#1E1B3A]/75 mt-0.5">{b.description}</p>
                    </div>
                  );
                })}
              </div>
            )}

            {rewardTab === 'trophies' && (
              <div className="space-y-2.5">
                {KIDS_TROPHIES.map((t) => {
                  const unlocked = totalStars >= t.requirementStars;
                  return (
                    <div
                      key={t.id}
                      className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                        unlocked
                          ? 'bg-[#FFF5DF] border-[#FFB84D]'
                          : 'bg-[#F5F3EC] border-[#1E1B3A]/10 opacity-75'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Trophy
                          className={`w-6 h-6 ${unlocked ? 'text-[#FFB84D]' : 'text-[#1E1B3A]/35'}`}
                        />
                        <div>
                          <p className="font-display font-bold text-sm text-[#1E1B3A]">{t.title}</p>
                          <p className="text-[11px] text-[#1E1B3A]/70">{t.subtitle}</p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[#6256D9]">
                        {unlocked ? 'Débloqué' : `${Math.max(0, t.requirementStars - totalStars)} ⭐ rest.`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {rewardTab === 'collections' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {KIDS_COLLECTIONS.map((card) => {
                  const unlocked = unlockedCollections.includes(card.id);
                  return (
                    <div
                      key={card.id}
                      className={`p-4 rounded-2xl border ${
                        unlocked
                          ? 'bg-[#EFEBFD] border-[#6256D9]/40'
                          : 'bg-[#F5F3EC] border-[#1E1B3A]/10 opacity-65'
                      }`}
                    >
                      <p className="text-[10px] font-bold text-[#6256D9]">{card.region}</p>
                      <p className="font-display font-bold text-sm text-[#1E1B3A] mt-0.5">
                        {card.title}
                      </p>
                      <p className="text-[11px] text-[#1E1B3A]/75 mt-1">
                        {unlocked ? card.fact : 'Complète une leçon pour révéler cette carte !'}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* 7-STEP INTERACTIVE LESSON MODAL */}
      <KidsLessonModal
        lesson={activeLesson}
        companionGender={companionGender}
        onClose={() => setActiveLesson(null)}
        onCompleteLesson={handleCompleteLesson}
        onRecordMistake={handleLessonMistake}
        onAskTutor={(lesson, wrongMsg) => {
          setActiveLesson(null);
          onOpenTutorWithContext?.(
            lesson.gradeCode,
            PRIMARY_SUBJECTS.find((s) => s.id === lesson.subjectId)?.label || 'Programme primaire',
            lesson.title,
            wrongMsg || lesson.discoveryText,
          );
        }}
      />

      {/* 10-STEP PHASE 2 PEDAGOGICAL LESSON ENGINE MODAL */}
      <PedagogicalLessonPlayer
        lesson={activeEngineLesson}
        companionGender={companionGender}
        isAuthenticated={isAuthenticated}
        onClose={() => setActiveEngineLesson(null)}
        onLaunchRemediationLesson={(remLesson) => setActiveEngineLesson(remLesson)}
        onLessonEvaluated={({ lesson, scorePercent, tracking, bundle }) => {
          if (tracking) setTrackingSummary(tracking);
          if (bundle && onAccountUpdated) {
            onAccountUpdated(bundle as AccountBundle);
          }
          setGamificationRefreshKey((k) => k + 1);
          if (scorePercent < lesson.finalEvaluationJson.passingScore) {
            handleLessonMistake(lesson.domainTitle);
          }
        }}
        onAskTutor={(lesson, note) => {
          setActiveEngineLesson(null);
          onOpenTutorWithContext?.(
            lesson.gradeCode,
            lesson.subjectLabel,
            lesson.lessonTitle,
            note || lesson.objective,
          );
        }}
      />
    </div>
  );
};
