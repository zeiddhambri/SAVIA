import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  Flame,
  Gem,
  Map,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trophy,
  WandSparkles,
} from 'lucide-react';
import type { AccountBundle, GamificationDashboardData } from '../types/savia.ts';
import { authFetch } from '../lib/firebase.ts';
import type { ChapterData } from '../data/curriculumCatalog.ts';

interface StudentAdventurePanelProps {
  account: AccountBundle;
  gradeCode: string;
  tierName: string;
  recommendedChapter: ChapterData;
  onOpenChapter: (slug: string) => void;
  onOpenTutor: () => void;
}

const WORLDS = [
  { name: 'Monde des mots', subject: 'Français & langues', icon: BookOpen, tone: 'from-violet-600 to-indigo-700' },
  { name: 'Royaume des nombres', subject: 'Mathématiques & logique', icon: Gem, tone: 'from-amber-400 to-orange-500' },
  { name: 'Planète découverte', subject: 'Sciences & exploration', icon: Brain, tone: 'from-emerald-400 to-teal-600' },
  { name: 'Village des idées', subject: 'Histoire, citoyenneté & arts', icon: Map, tone: 'from-rose-400 to-pink-600' },
];

export const StudentAdventurePanel: React.FC<StudentAdventurePanelProps> = ({
  account,
  gradeCode,
  tierName,
  recommendedChapter,
  onOpenChapter,
  onOpenTutor,
}) => {
  const profile = account.studentProfile;
  const [gameStats, setGameStats] = useState<GamificationDashboardData | null>(null);
  const [gameStatsLoaded, setGameStatsLoaded] = useState(false);
  useEffect(() => {
    let active = true;
    setGameStatsLoaded(false);
    authFetch('/api/gamification/dashboard?gradeCode=' + encodeURIComponent(gradeCode))
      .then(async (response) => {
        if (!response.ok) throw new Error('Gamification data unavailable');
        return (await response.json()) as GamificationDashboardData;
      })
      .then((data) => { if (active) setGameStats(data); })
      .catch(() => { if (active) setGameStats(null); })
      .finally(() => { if (active) setGameStatsLoaded(true); });
    return () => { active = false; };
  }, [gradeCode]);
  const level = Math.max(1, profile?.levelNumber ?? 1);
  const stars = gameStats?.saviaStars ?? null;
  const streak = gameStats?.regularityDays ?? null;
  const weeklyGoal = Math.max(1, profile?.weeklyGoalMinutes ?? 150);
  const weeklyDone = Math.max(0, profile?.weeklyDoneMinutes ?? 0);
  const weeklyPercent = Math.min(100, Math.round((weeklyDone / weeklyGoal) * 100));
  const mastered = account.progress.filter((item) => item.status === 'mastered').length;
  const attempted = account.progress.filter((item) => item.attemptsCount > 0).length;
  const assessmentCount = account.assessments.length;
  const nextAction = account.progress.find((item) => item.status !== 'mastered');

  return (
    <section className="space-y-5" aria-label="Mon aventure SAVIA">
      <div className="relative overflow-hidden rounded-[30px] bg-gradient-to-br from-[#211A55] via-[#4034A0] to-[#6557D9] p-6 sm:p-8 text-white shadow-lg">
        <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute bottom-[-5rem] right-1/4 h-48 w-48 rounded-full bg-amber-300/20 blur-3xl" />
        <div className="relative grid grid-cols-1 lg:grid-cols-[1.4fr_0.8fr] gap-6 items-center">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-bold tracking-wide text-violet-100">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              TA CAMPAGNE D’APPRENTISSAGE · {gradeCode}
            </div>
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">Chaque savoir débloque un nouveau monde.</h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/75">
                Tu avances à ton rythme. Les points célèbrent tes efforts, les badges tes progrès et les niveaux tes compétences.
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-200">Prochaine quête recommandée</p>
                  <p className="mt-1 font-display text-lg font-bold">{recommendedChapter.title}</p>
                  <p className="text-xs text-white/65">{recommendedChapter.gradeCode} · adaptée à ton parcours</p>
                </div>
                <button onClick={() => onOpenChapter(recommendedChapter.slug)} className="inline-flex items-center gap-2 rounded-full bg-amber-300 px-4 py-2.5 text-xs font-extrabold text-[#241B59] transition hover:bg-amber-200 focus:outline-none focus:ring-2 focus:ring-white">
                  Commencer <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
            <button onClick={onOpenTutor} className="inline-flex items-center gap-2 text-xs font-bold text-white/85 transition hover:text-white">
              <WandSparkles className="h-4 w-4 text-amber-300" /> Besoin d’un indice ? Demande à ton coach IA
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-amber-200"><Star className="h-5 w-5 fill-current" /><span className="text-[11px] font-bold uppercase">Étoiles</span></div>
              <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">{stars === null ? (gameStatsLoaded ? '—' : '…') : stars}</p>
              <p className="text-[11px] text-white/65">Ton trésor gagné</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-cyan-200"><Trophy className="h-5 w-5" /><span className="text-[11px] font-bold uppercase">Niveau</span></div>
              <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">{level}</p>
              <p className="text-[11px] text-white/65">{tierName} · {profile?.xpPoints ?? 0} XP</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-orange-200"><Flame className="h-5 w-5" /><span className="text-[11px] font-bold uppercase">Régularité</span></div>
              <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">{streak === null ? (gameStatsLoaded ? '—' : '…') : streak}<span className="ml-1 text-sm">j</span></p>
              <p className="text-[11px] text-white/65">Jours d’apprentissage</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-emerald-200"><ShieldCheck className="h-5 w-5" /><span className="text-[11px] font-bold uppercase">Maîtrisées</span></div>
              <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">{mastered}</p>
              <p className="text-[11px] text-white/65">Compétences validées</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-4">
        <div className="rounded-[24px] border border-[#6256D9]/15 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6256D9]">Défi de la semaine</p>
              <h3 className="mt-1 font-display text-lg font-bold text-[#1E1B3A]">Fais grandir ton savoir</h3>
            </div>
            <Target className="h-7 w-7 text-[#6256D9]" />
          </div>
          <div className="flex items-end justify-between gap-3">
            <p className="text-sm text-[#1E1B3A]/70">Ton temps d’apprentissage cette semaine</p>
            <p className="font-display text-xl font-extrabold tabular-nums text-[#1E1B3A]">{weeklyDone}<span className="text-xs font-semibold text-[#1E1B3A]/55"> / {weeklyGoal} min</span></p>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-[#EFEBFD]">
            <div className="h-full rounded-full bg-gradient-to-r from-[#46C7A5] to-[#6256D9] transition-all" style={{ width: weeklyPercent + '%' }} />
          </div>
          <p className="text-xs font-semibold text-[#0E7C61]">{weeklyPercent >= 100 ? 'Objectif hebdomadaire atteint. Bravo !' : weeklyPercent + '% du défi accompli — chaque session compte.'}</p>
        </div>
        <div className="rounded-[24px] border border-amber-300/50 bg-gradient-to-br from-[#FFF9E9] to-[#FFF0C9] p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800">Ta prochaine victoire</p>
              <h3 className="mt-1 font-display text-lg font-bold text-[#1E1B3A]">{nextAction ? 'Renforce une compétence' : 'Explore un nouveau chapitre'}</h3>
            </div>
            <Gem className="h-7 w-7 text-amber-600" />
          </div>
          <p className="text-sm leading-relaxed text-[#5D4720]">
            {nextAction ? 'Continue à pratiquer « ' + nextAction.competencyTitle + ' ». Les erreurs sont des indices pour progresser, pas des échecs.' : 'Choisis une nouvelle quête et ajoute une compétence à ton coffre de réussites.'}
          </p>
          <button onClick={() => onOpenChapter(recommendedChapter.slug)} className="inline-flex items-center gap-2 rounded-full bg-[#241B59] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#4034A0]">
            Partir à l’aventure <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6256D9]">Carte des univers</p>
            <h3 className="font-display text-xl font-bold text-[#1E1B3A]">Choisis ton prochain monde</h3>
          </div>
          <p className="text-xs text-[#1E1B3A]/55">4 territoires de connaissance à explorer</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {WORLDS.map((world, index) => {
            const Icon = world.icon;
            const count = index === 0
              ? account.progress.filter((p) => /fran|lect|lang/i.test(p.competencyTitle)).length
              : index === 1
                ? account.progress.filter((p) => /math|calcul|nombre|géom/i.test(p.competencyTitle)).length
                : index === 2
                  ? account.progress.filter((p) => /science|vivant|matière|monde/i.test(p.competencyTitle)).length
                  : account.progress.filter((p) => /histoire|geo|citoy|art/i.test(p.competencyTitle)).length;
            return (
              <button key={world.name} onClick={() => onOpenChapter(recommendedChapter.slug)} className="group overflow-hidden rounded-2xl border border-[#6256D9]/10 bg-white text-left transition hover:-translate-y-1 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#6256D9]">
                <div className={'bg-gradient-to-br ' + world.tone + ' p-4 text-white'}>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-white/20 px-2 py-1 text-[10px] font-bold">ZONE 0{index + 1}</span>
                    <Icon className="h-7 w-7 transition group-hover:scale-110" />
                  </div>
                  <p className="mt-5 font-display text-lg font-extrabold">{world.name}</p>
                  <p className="text-[11px] text-white/80">{world.subject}</p>
                </div>
                <div className="flex items-center justify-between p-3">
                  <span className="text-[11px] font-semibold text-[#1E1B3A]/65">{count} compétences suivies</span>
                  <ArrowRight className="h-4 w-4 text-[#6256D9]" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#46C7A5]/25 bg-[#E8F9F3] px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0E7C61]">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          Pas de classement public, pas de pénalité : on récompense la progression, l’effort et la maîtrise.
        </div>
        <div className="text-[11px] font-bold text-[#0E7C61]">{attempted} compétences travaillées · {assessmentCount} évaluations</div>
      </div>
    </section>
  );
};
