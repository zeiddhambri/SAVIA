import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Compass,
  Flame,
  Heart,
  MapPin,
  Palette,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  CompanionGender,
  GamificationBadgeView,
  GamificationDashboardData,
  PedagogicalLesson,
  SaviaWorldKey,
} from '../types/savia.ts';
import type { KidsLesson, PrimaryGradeCode, PrimaryPeriodId } from '../data/primaryKidsCatalog.ts';
import { PRIMARY_PERIODS } from '../data/primaryKidsCatalog.ts';
import { authFetch } from '../lib/firebase.ts';
import { SaviIllustration } from './SaviaBrand.tsx';

interface GamificationHubProps {
  gradeCode: PrimaryGradeCode;
  companionGender: CompanionGender;
  isAuthenticated: boolean;
  completedLessonIds: string[];
  gradeLessons: KidsLesson[];
  engineLessons: PedagogicalLesson[];
  refreshKey?: number;
  onOpenKidsLesson: (lesson: KidsLesson) => void;
  onOpenEngineLesson: (lesson: PedagogicalLesson) => void;
}

function BadgeEmblem({ visualKey, accentColor, unlocked }: { visualKey: string; accentColor: string; unlocked: boolean }) {
  const bg = unlocked ? accentColor : '#D5D1E4';
  const Icon =
    visualKey === 'book_star'
      ? BookOpen
      : visualKey === 'compass_math'
        ? Compass
        : visualKey === 'abacus_crown'
          ? Calculator
          : visualKey === 'leaf_telescope'
            ? Sparkles
            : visualKey === 'calendar_flame'
              ? Flame
              : Heart;

  return (
    <div
      className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 transition-transform"
      style={{ backgroundColor: bg }}
    >
      <Icon className="w-6 h-6" />
    </div>
  );
}

const REASON_LABEL: Record<string, string> = {
  exercise: 'Exercice réalisé',
  comprehension: 'Notion comprise',
  regularity: 'Régularité quotidienne',
  progress: 'Progrès constaté',
  effort: 'Effort & persévérance',
  challenge: 'Défi relevé',
  mission: 'Mission quotidienne',
  badge: 'Badge débloqué',
};

const WORLD_SUBJECT_MAP: Record<SaviaWorldKey, string[]> = {
  monde_des_mots: ['francais'],
  royaume_nombres: ['maths'],
  planete_decouverte: ['qlm'],
  village_explorateurs: ['emc'],
  atelier_creatif: ['arts', 'langues'],
};

const FRAME_STYLE: Record<string, string> = {
  frame_classic: 'border-[#6256D9]/25 bg-white',
  frame_soleil: 'border-[#FFB84D] bg-gradient-to-br from-[#FFFDF7] to-[#FFF5DF]',
  frame_menthe: 'border-[#46C7A5] bg-gradient-to-br from-[#F7FEFB] to-[#E8F9F3]',
};

const BANNER_STYLE: Record<string, string> = {
  banner_ivoire: 'bg-[#F5F3EC]',
  banner_etoiles: 'bg-gradient-to-r from-[#EFEBFD] via-[#F5F3EC] to-[#FFF5DF]',
  banner_carthage: 'bg-gradient-to-r from-[#E8F9F3] via-[#F5F3EC] to-[#FFEBEF]',
};

const ACCESSORY_LABEL: Record<string, string> = {
  acc_none: 'Tenue classique',
  acc_boussole: 'Boussole d’Explorateur',
  acc_couronne_lecture: 'Plume de Lecture',
  acc_beret_artiste: 'Béret de l’Atelier',
};

export const GamificationHub: React.FC<GamificationHubProps> = ({
  gradeCode,
  companionGender,
  isAuthenticated,
  completedLessonIds,
  gradeLessons,
  engineLessons,
  refreshKey = 0,
  onOpenKidsLesson,
  onOpenEngineLesson,
}) => {
  const [data, setData] = useState<GamificationDashboardData | null>(null);
  const [activeWorld, setActiveWorld] = useState<SaviaWorldKey>('monde_des_mots');
  const [selectedMapPeriod, setSelectedMapPeriod] = useState<PrimaryPeriodId | 'all'>('all');
  const [hubTab, setHubTab] = useState<'worlds' | 'map' | 'badges' | 'customize' | 'collective'>('worlds');
  const [statusMessage, setStatusMessage] = useState('');
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  const loadDashboard = async () => {
    try {
      const url = `/api/gamification/dashboard?gradeCode=${encodeURIComponent(gradeCode)}`;
      const res = isAuthenticated ? await authFetch(url) : await fetch(url);
      if (!res.ok) return;
      const json = (await res.json()) as GamificationDashboardData;
      setData(json);
      if (json.activeWorldKey) {
        setActiveWorld(json.activeWorldKey);
      }
    } catch {
      // resilient fallback
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [gradeCode, isAuthenticated, refreshKey]);

  const handleEquipCosmetic = async (cosmeticId: string) => {
    if (!isAuthenticated) {
      setStatusMessage('Connecte ton compte pour sauvegarder ta personnalisation sur tous tes appareils.');
      return;
    }
    setStatusMessage('');
    try {
      const res = await authFetch('/api/gamification/cosmetic', {
        method: 'PATCH',
        body: JSON.stringify({ cosmeticId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatusMessage(json.error || 'Action impossible.');
      } else {
        setData(json as GamificationDashboardData);
        setStatusMessage('Profil personnalisé et synchronisé !');
      }
    } catch {
      setStatusMessage('Connexion interrompue.');
    }
  };

  const handleSelectWorld = async (worldKey: SaviaWorldKey) => {
    setActiveWorld(worldKey);
    if (isAuthenticated) {
      try {
        await authFetch('/api/gamification/cosmetic', {
          method: 'PATCH',
          body: JSON.stringify({ activeWorldKey: worldKey }),
        });
      } catch {
        // silent sync
      }
    }
  };

  const worldLessons = useMemo(() => {
    const allowedSubjects = WORLD_SUBJECT_MAP[activeWorld] || ['francais'];
    return gradeLessons.filter(
      (l) =>
        allowedSubjects.includes(l.subjectId) &&
        (selectedMapPeriod === 'all' || l.periodId === selectedMapPeriod),
    );
  }, [gradeLessons, activeWorld, selectedMapPeriod]);

  const currentWorldObj =
    data?.worlds.find((w) => w.worldKey === activeWorld) || data?.worlds[0];

  const unlockedBadgesCount = data?.badges.filter((b) => b.unlocked).length ?? 0;

  return (
    <section
      id="kids-univers"
      className="rounded-[32px] bg-white border border-[#6256D9]/15 shadow-sm p-6 sm:p-8 space-y-6"
    >
      {/* Header & Étoiles SAVIA Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#1E1B3A]/10 pb-5">
        <div className="space-y-1">
          <p className="text-xs font-bold text-[#6256D9]">
            Univers d’aventure SAVIA · {gradeCode} · Synchronisé entre tes appareils
          </p>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#1E1B3A]">
            Les 5 Mondes, Carte d’aventure & Récompenses
          </h2>
          <p className="text-sm text-[#1E1B3A]/75 max-w-2xl">
            Gagne des Étoiles SAVIA pour tes efforts, ta régularité et ta compréhension — jamais pour la simple vitesse.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm font-bold text-[#1E1B3A]">
          <div className="px-4 py-2.5 rounded-2xl bg-[#FFF5DF] border border-[#FFB84D]/50 flex items-center gap-2">
            <Star className="w-5 h-5 text-[#D97706] fill-[#FFB84D]" />
            <span className="font-mono-num text-base">{data?.saviaStars ?? 0}</span>
            <span className="text-xs text-[#8A4F00]">Étoiles SAVIA</span>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-[#E8F9F3] border border-[#46C7A5]/45 flex items-center gap-2">
            <Award className="w-5 h-5 text-[#0E7C61]" />
            <span className="font-mono-num text-base">
              {unlockedBadgesCount}/{data?.badges.length ?? 6}
            </span>
            <span className="text-xs text-[#0E7C61]">Badges</span>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-[#EFEBFD] border border-[#6256D9]/25 flex items-center gap-2">
            <Flame className="w-5 h-5 text-[#6256D9]" />
            <span className="font-mono-num text-base">{data?.regularityDays ?? 1} j</span>
            <span className="text-xs text-[#6256D9]">Régularité</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[#F5F3EC] border border-[#6256D9]/15">
        {(
          [
            { id: 'worlds', label: '5 Mondes & Missions' },
            { id: 'map', label: 'Carte d’aventure (5 périodes)' },
            { id: 'badges', label: 'Badges & Étoiles SAVIA' },
            { id: 'customize', label: 'Personnaliser mon profil' },
            { id: 'collective', label: 'Défis personnels & collectifs' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setHubTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              hubTab === tab.id
                ? 'bg-[#6256D9] text-white shadow-sm'
                : 'text-[#1E1B3A]/75 hover:text-[#1E1B3A] hover:bg-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {statusMessage && (
        <div className="px-4 py-2.5 rounded-2xl bg-[#E8F9F3] border border-[#46C7A5] text-xs font-bold text-[#0E7C61]">
          {statusMessage}
        </div>
      )}

      {/* TAB 1: 5 MONDES + 3 MISSIONS QUOTIDIENNES */}
      {hubTab === 'worlds' && (
        <div className="space-y-8">
          {/* 5 Worlds Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {(data?.worlds || []).map((w) => {
              const selected = activeWorld === w.worldKey;
              const subjects = WORLD_SUBJECT_MAP[w.worldKey] || [];
              const wLessons = gradeLessons.filter((l) => subjects.includes(l.subjectId));
              const wDone = wLessons.filter((l) => completedLessonIds.includes(l.id)).length;
              const hasImgError = imageErrors[w.worldKey];

              return (
                <button
                  key={w.worldKey}
                  type="button"
                  onClick={() => handleSelectWorld(w.worldKey)}
                  className={`text-left rounded-3xl overflow-hidden border-2 transition-all cursor-pointer flex flex-col justify-between bg-white ${
                    selected
                      ? 'border-[#6256D9] ring-2 ring-[#6256D9]/20 -translate-y-0.5'
                      : 'border-[#6256D9]/15 hover:border-[#6256D9]/50'
                  }`}
                >
                  <div className="relative h-32 w-full bg-[#F5F3EC] overflow-hidden">
                    {!hasImgError ? (
                      <img
                        src={w.imageUrl}
                        alt={w.title}
                        referrerPolicy="no-referrer"
                        onError={() => setImageErrors((prev) => ({ ...prev, [w.worldKey]: true }))}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center text-white font-display font-bold text-sm p-3 text-center"
                        style={{ backgroundColor: w.accentColor }}
                      >
                        {w.title}
                      </div>
                    )}
                  </div>
                  <div className="p-4 space-y-1.5 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] font-bold" style={{ color: w.accentColor }}>
                        {w.subtitle}
                      </p>
                      <h3 className="font-display font-bold text-base text-[#1E1B3A] leading-snug">
                        {w.title}
                      </h3>
                      <p className="text-[11px] text-[#1E1B3A]/70 mt-1 line-clamp-2">
                        {w.description}
                      </p>
                    </div>
                    <p className="text-[11px] font-bold text-[#0E7C61] pt-2">
                      {wDone}/{wLessons.length} étapes · {w.rewardFocus}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active World Spotlight + Daily Missions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {currentWorldObj && (
              <div className="lg:col-span-5 rounded-3xl bg-[#F5F3EC] border border-[#6256D9]/15 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold" style={{ color: currentWorldObj.accentColor }}>
                      Monde sélectionné · {currentWorldObj.subtitle}
                    </p>
                    <h3 className="font-display font-bold text-xl text-[#1E1B3A]">
                      {currentWorldObj.title}
                    </h3>
                  </div>
                  <MapPin className="w-5 h-5 text-[#6256D9] shrink-0" />
                </div>
                <p className="text-xs text-[#1E1B3A]/80 leading-relaxed">
                  {currentWorldObj.description}
                </p>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#1E1B3A]">
                    Prochaines activités dans ce monde ({worldLessons.length}) :
                  </p>
                  {worldLessons.slice(0, 3).map((l) => {
                    const isDone = completedLessonIds.includes(l.id);
                    return (
                      <div
                        key={l.id}
                        className="p-3 rounded-2xl bg-white border border-[#6256D9]/15 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1E1B3A] truncate">{l.title}</p>
                          <p className="text-[11px] text-[#1E1B3A]/65">
                            {l.periodId} · +{l.rewardStars} ⭐ · {isDone ? 'Validée' : 'Disponible'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenKidsLesson(l)}
                          className="px-3.5 py-1.5 rounded-full bg-[#6256D9] text-white text-xs font-bold shrink-0 cursor-pointer"
                        >
                          {isDone ? 'Revoir' : 'Explorer'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3 Adaptive Daily Missions */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#6256D9]">
                    Renouvelées selon ton niveau ({gradeCode}) et tes progrès
                  </p>
                  <h3 className="font-display font-bold text-xl text-[#1E1B3A]">
                    Tes 3 missions quotidiennes personnalisées
                  </h3>
                </div>
              </div>

              <div className="space-y-3">
                {(data?.dailyMissions || []).map((m) => {
                  const pct = Math.min(100, Math.round((m.progressCount / Math.max(1, m.targetCount)) * 100));
                  const matchingEngine =
                    (m.lessonSlug && engineLessons.find((el) => el.slug === m.lessonSlug)) ||
                    engineLessons.find((el) => el.subjectCode === m.subjectCode);
                  const matchingKids = gradeLessons.find((kl) => kl.subjectId === m.subjectCode);

                  return (
                    <div
                      key={m.missionCode}
                      className={`p-4 rounded-2xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        m.completed
                          ? 'bg-[#E8F9F3] border-[#46C7A5]'
                          : 'bg-[#FAF9FE] border-[#6256D9]/15'
                      }`}
                    >
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2 text-xs font-bold">
                          <span className="text-[#6256D9]">Mission {m.slotIndex}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#B56900]">+{m.rewardStars} Étoiles SAVIA</span>
                          {m.completed && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#0E7C61]">Accomplie</span>
                            </>
                          )}
                        </div>
                        <p className="font-display font-bold text-base text-[#1E1B3A]">{m.title}</p>
                        <p className="text-xs text-[#1E1B3A]/75">{m.description}</p>
                        <div className="flex items-center gap-2 pt-1">
                          <div className="flex-1 h-2 rounded-full bg-white border border-[#6256D9]/15 overflow-hidden max-w-xs">
                            <div
                              className="h-full rounded-full bg-[#46C7A5] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono-num text-[11px] font-bold text-[#1E1B3A]/75">
                            {m.progressCount}/{m.targetCount}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (matchingEngine) onOpenEngineLesson(matchingEngine);
                          else if (matchingKids) onOpenKidsLesson(matchingKids);
                        }}
                        className={`px-4 py-2.5 min-h-[42px] rounded-full text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                          m.completed
                            ? 'bg-white text-[#0E7C61] border border-[#46C7A5]'
                            : 'bg-[#6256D9] hover:bg-[#5145c7] text-white'
                        }`}
                      >
                        <PlayCircle className="w-4 h-4" />
                        <span>{m.completed ? 'Rejouer' : 'Commencer'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CARTE D'AVENTURE INTERACTIVE (5 PÉRIODES, CHAPITRES, ÉTAPES VALIDÉES & RÉCOMPENSES) */}
      {hubTab === 'map' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#1E1B3A]/80">
              Visualise les 5 périodes scolaires du {gradeCode}, tes étapes validées et les récompenses à débloquer.
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedMapPeriod('all')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  selectedMapPeriod === 'all' ? 'bg-[#6256D9] text-white' : 'bg-[#F5F3EC] text-[#1E1B3A]'
                }`}
              >
                Toutes les périodes
              </button>
              {PRIMARY_PERIODS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedMapPeriod(p.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                    selectedMapPeriod === p.id ? 'bg-[#6256D9] text-white' : 'bg-[#F5F3EC] text-[#1E1B3A]'
                  }`}
                >
                  {p.id}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Timeline Path across 5 Periods */}
          <div className="space-y-4">
            {PRIMARY_PERIODS.filter(
              (p) => selectedMapPeriod === 'all' || selectedMapPeriod === p.id,
            ).map((period) => {
              const pKids = gradeLessons.filter((l) => l.periodId === period.id);
              const pEngine = engineLessons.filter(
                (l) => l.periodCode === period.id && !l.isRemediation,
              );
              const doneCount = pKids.filter((l) => completedLessonIds.includes(l.id)).length;
              const periodStars = pKids
                .filter((l) => completedLessonIds.includes(l.id))
                .reduce((acc, l) => acc + l.rewardStars, 0);

              return (
                <div
                  key={period.id}
                  className="p-5 rounded-3xl bg-[#FAF9FE] border border-[#6256D9]/15 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-[#6256D9] text-white font-display font-bold text-sm flex items-center justify-center">
                        {period.id}
                      </div>
                      <div>
                        <h3 className="font-display font-bold text-base text-[#1E1B3A]">
                          {period.label} — {period.subtitle}
                        </h3>
                        <p className="text-xs text-[#1E1B3A]/70">
                          {doneCount}/{pKids.length} étapes validées · {pEngine.length} leçons officielles · {periodStars} ⭐ obtenues
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {pKids.map((kl) => {
                      const isDone = completedLessonIds.includes(kl.id);
                      return (
                        <button
                          key={kl.id}
                          type="button"
                          onClick={() => onOpenKidsLesson(kl)}
                          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                            isDone
                              ? 'bg-[#E8F9F3] border-[#46C7A5]'
                              : 'bg-white border-[#6256D9]/15 hover:border-[#6256D9]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                            <span className="text-[#6256D9]">{kl.skillCode}</span>
                            {isDone ? (
                              <span className="text-[#0E7C61] inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Validée
                              </span>
                            ) : (
                              <span className="text-[#B56900]">+{kl.rewardStars} ⭐</span>
                            )}
                          </div>
                          <p className="font-display font-bold text-sm text-[#1E1B3A]">{kl.title}</p>
                          <p className="text-[11px] text-[#1E1B3A]/65">
                            Récompense : {kl.rewardBadge}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: BADGES & JOURNAL DES ÉTOILES SAVIA */}
      {hubTab === 'badges' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(data?.badges || []).map((badge: GamificationBadgeView) => {
              const pct = Math.min(
                100,
                Math.round((badge.progressCurrent / Math.max(1, badge.progressTarget)) * 100),
              );
              return (
                <div
                  key={badge.code}
                  className={`p-5 rounded-3xl border-2 space-y-3 ${
                    badge.unlocked
                      ? 'bg-[#E8F9F3]/60 border-[#46C7A5]'
                      : 'bg-[#FAF9FE] border-[#6256D9]/15'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <BadgeEmblem
                      visualKey={badge.visualKey}
                      accentColor={badge.accentColor}
                      unlocked={badge.unlocked}
                    />
                    <span
                      className={`text-xs font-bold ${
                        badge.unlocked ? 'text-[#0E7C61]' : 'text-[#6256D9]'
                      }`}
                    >
                      {badge.unlocked ? 'Obtenu' : `+${badge.rewardStars} ⭐`}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display font-bold text-lg text-[#1E1B3A]">{badge.title}</h3>
                    <p className="text-xs text-[#1E1B3A]/75 mt-1 leading-relaxed">
                      {badge.description}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#1E1B3A]/70">
                      <span>Condition vérifiée côté serveur</span>
                      <span className="font-mono-num">
                        {badge.progressCurrent}/{badge.progressTarget}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white border border-[#6256D9]/15 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: badge.unlocked ? '#46C7A5' : badge.accentColor,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Étoiles SAVIA Ledger */}
          <div className="p-5 rounded-3xl bg-[#F5F3EC] border border-[#6256D9]/15 space-y-3">
            <h3 className="font-display font-bold text-lg text-[#1E1B3A]">
              Historique de tes Étoiles SAVIA (efforts, compréhension, régularité)
            </h3>
            {!data || data.recentStarsLedger.length === 0 ? (
              <p className="text-xs text-[#1E1B3A]/75">
                {isAuthenticated
                  ? 'Complète un exercice, une leçon ou pose une question au tuteur pour gagner tes premières Étoiles SAVIA !'
                  : 'Connecte ton compte pour enregistrer et synchroniser tes Étoiles SAVIA entre tous tes appareils.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {data.recentStarsLedger.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3 rounded-2xl bg-white border border-[#6256D9]/12 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#1E1B3A] truncate">{entry.label}</p>
                      <p className="text-[11px] text-[#6256D9]">
                        {REASON_LABEL[entry.reasonType] || entry.reasonType}
                      </p>
                    </div>
                    <span className="font-mono-num font-bold text-[#B56900] shrink-0">
                      +{entry.starsDelta} ⭐
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: PERSONNALISATION DU PROFIL (SANS ACHAT COMPULSIF) */}
      {hubTab === 'customize' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Live Companion Card Preview */}
          <div
            className={`lg:col-span-5 rounded-3xl border-2 p-6 space-y-4 ${
              FRAME_STYLE[data?.equippedFrame || 'frame_classic'] || FRAME_STYLE.frame_classic
            } ${BANNER_STYLE[data?.equippedBanner || 'banner_ivoire'] || ''}`}
          >
            <p className="text-xs font-bold text-[#6256D9]">Aperçu de ton profil {gradeCode}</p>
            <div className="flex items-center gap-4">
              <SaviIllustration mood="celebrating" size={76} companion={companionGender} />
              <div className="space-y-1">
                <h3 className="font-display font-bold text-xl text-[#1E1B3A]">
                  {companionGender === 'girl' ? 'Savia' : 'Savi'} & Toi
                </h3>
                <p className="text-xs font-bold text-[#0E7C61]">
                  {ACCESSORY_LABEL[data?.equippedAccessory || 'acc_none']}
                </p>
                <p className="text-xs text-[#1E1B3A]/75 font-mono-num">
                  {data?.saviaStars ?? 0} Étoiles SAVIA · {unlockedBadgesCount} badge(s)
                </p>
              </div>
            </div>
            <p className="text-xs text-[#1E1B3A]/80 bg-white/80 p-3 rounded-2xl border border-[#6256D9]/15">
              Aucun achat compulsif : tous les cadres, accessoires et décors se débloquent simplement grâce à tes progrès et restent acquis pour toujours.
            </p>
          </div>

          {/* Cosmetics Unlock Grid */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(data?.cosmetics || []).map((item) => (
              <div
                key={item.id}
                className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 ${
                  item.equipped
                    ? 'bg-[#EFEBFD] border-[#6256D9]'
                    : item.unlocked
                      ? 'bg-white border-[#46C7A5]/45'
                      : 'bg-[#F5F3EC] border-[#1E1B3A]/10 opacity-85'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="text-[#6256D9]">
                      {item.slot === 'frame'
                        ? 'Cadre'
                        : item.slot === 'accessory'
                          ? 'Accessoire'
                          : 'Décor'}
                    </span>
                    <span className={item.unlocked ? 'text-[#0E7C61]' : 'text-[#B56900]'}>
                      {item.unlocked ? 'Débloqué' : item.unlockRequirementLabel}
                    </span>
                  </div>
                  <h4 className="font-display font-bold text-base text-[#1E1B3A]">{item.title}</h4>
                  <p className="text-xs text-[#1E1B3A]/75">{item.description}</p>
                </div>

                <button
                  type="button"
                  disabled={!item.unlocked || item.equipped}
                  onClick={() => handleEquipCosmetic(item.id)}
                  className={`w-full py-2 rounded-full text-xs font-bold cursor-pointer disabled:cursor-default ${
                    item.equipped
                      ? 'bg-[#46C7A5] text-[#1E1B3A]'
                      : item.unlocked
                        ? 'bg-[#6256D9] text-white hover:bg-[#5145c7]'
                        : 'bg-white text-[#1E1B3A]/50 border border-[#1E1B3A]/15'
                  }`}
                >
                  {item.equipped ? 'Équipé' : item.unlocked ? 'Choisir' : 'À débloquer par tes efforts'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: DÉFIS PERSONNELS & COLLECTIFS (ZÉRO CLASSEMENT COMPÉTITIF) */}
      {hubTab === 'collective' && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-[#E8F9F3] border border-[#46C7A5]/45 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#0E7C61] shrink-0 mt-0.5" />
            <p className="text-xs text-[#1E1B3A] leading-relaxed">
              {data?.privacyGuarantee ||
                'Aucun classement compétitif individuel entre enfants et aucune exposition publique des résultats scolaires.'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Personal Challenges */}
            <div className="p-5 rounded-3xl bg-[#FAF9FE] border border-[#6256D9]/15 space-y-4">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-[#6256D9]" />
                <h3 className="font-display font-bold text-lg text-[#1E1B3A]">
                  Tes défis personnels
                </h3>
              </div>
              <div className="space-y-3">
                {(data?.personalMilestones || []).map((pm) => {
                  const pct = Math.min(100, Math.round((pm.current / Math.max(1, pm.target)) * 100));
                  return (
                    <div key={pm.id} className="p-3.5 rounded-2xl bg-white border border-[#6256D9]/12 space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#1E1B3A]">{pm.title}</span>
                        <span className="font-mono-num text-[#6256D9]">
                          {pm.current}/{pm.target}
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-[#F5F3EC] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#6256D9] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Collective Cooperative Challenges */}
            <div className="p-5 rounded-3xl bg-[#FAF9FE] border border-[#46C7A5]/35 space-y-4">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#0E7C61]" />
                <h3 className="font-display font-bold text-lg text-[#1E1B3A]">
                  Défis collectifs coopératifs
                </h3>
              </div>
              <div className="space-y-3">
                {(data?.collectiveChallenges || []).map((ch) => (
                  <div key={ch.code} className="p-4 rounded-2xl bg-white border border-[#46C7A5]/30 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display font-bold text-sm text-[#1E1B3A]">{ch.title}</p>
                      <span className="font-mono-num text-xs font-bold text-[#0E7C61]">
                        {ch.percentComplete}%
                      </span>
                    </div>
                    <p className="text-xs text-[#1E1B3A]/75">{ch.description}</p>
                    <div className="w-full h-3 rounded-full bg-[#F5F3EC] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#46C7A5] to-[#FFB84D] transition-all"
                        style={{ width: `${ch.percentComplete}%` }}
                      />
                    </div>
                    <p className="text-[11px] font-semibold text-[#1E1B3A]/70">
                      {ch.currentStars} / {ch.targetStars} Étoiles rassemblées ensemble ({ch.contributorsCount} participants anonymisés)
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
