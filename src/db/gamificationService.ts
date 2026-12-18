import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  assessments,
  auditLogs,
  collectiveChallenges,
  gamificationBadges,
  gamificationMissions,
  gamificationWorlds,
  learningProgress,
  studentBadges,
  studentDailyMissions,
  studentGamificationProfiles,
  studentProfiles,
  studentStarLedger,
} from './schema.ts';
import type {
  CollectiveChallengeView,
  CosmeticItemDef,
  DailyMissionView,
  GamificationBadgeView,
  GamificationDashboardData,
  GamificationWorldDef,
  SaviaWorldKey,
  StarLedgerEntryView,
  StarReasonType,
} from '../types/savia.ts';

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export const COSMETIC_CATALOG: Array<Omit<CosmeticItemDef, 'unlocked' | 'equipped'>> = [
  {
    id: 'frame_classic',
    slot: 'frame',
    title: 'Cadre Ivoire Doux',
    description: 'Le cadre chaleureux classique de ton compagnon SAVIA.',
    unlockRequirementLabel: 'Offert dès le départ',
    requiredStars: 0,
    accentColor: '#6256D9',
  },
  {
    id: 'frame_soleil',
    slot: 'frame',
    title: 'Cadre Rayons Soleil',
    description: 'Un halo doré qui célèbre tes premiers efforts quotidiens.',
    unlockRequirementLabel: 'Obtenir 15 Étoiles SAVIA',
    requiredStars: 15,
    accentColor: '#FFB84D',
  },
  {
    id: 'frame_menthe',
    slot: 'frame',
    title: 'Cadre Feuillage Menthe',
    description: 'Inspiré des jardins de Planète Découverte.',
    unlockRequirementLabel: 'Badge Curieux des sciences ou 35 Étoiles',
    requiredStars: 35,
    requiredBadgeCode: 'curieux_sciences',
    accentColor: '#46C7A5',
  },
  {
    id: 'acc_none',
    slot: 'accessory',
    title: 'Tenue d’origine',
    description: 'Ton compagnon Savi ou Savia avec ses lunettes rondes.',
    unlockRequirementLabel: 'Disponible dès le départ',
    requiredStars: 0,
    accentColor: '#6256D9',
  },
  {
    id: 'acc_boussole',
    slot: 'accessory',
    title: 'Boussole d’Explorateur',
    description: 'L’accessoire fétiche pour tracer ta route sur la carte.',
    unlockRequirementLabel: 'Obtenir 20 Étoiles SAVIA',
    requiredStars: 20,
    accentColor: '#46C7A5',
  },
  {
    id: 'acc_couronne_lecture',
    slot: 'accessory',
    title: 'Plume de Lecture',
    description: 'Récompense de tes découvertes dans le Monde des Mots.',
    unlockRequirementLabel: 'Badge Champion de lecture ou 40 Étoiles',
    requiredStars: 40,
    requiredBadgeCode: 'champion_lecture',
    accentColor: '#6256D9',
  },
  {
    id: 'acc_beret_artiste',
    slot: 'accessory',
    title: 'Béret de l’Atelier',
    description: 'Pour créer et explorer les langues avec style.',
    unlockRequirementLabel: 'Obtenir 55 Étoiles SAVIA',
    requiredStars: 55,
    accentColor: '#FF7185',
  },
  {
    id: 'banner_ivoire',
    slot: 'banner',
    title: 'Fond Ivoire SAVIA',
    description: 'Doux, lisible et reposant pour lire sans fatigue.',
    unlockRequirementLabel: 'Disponible dès le départ',
    requiredStars: 0,
    accentColor: '#6256D9',
  },
  {
    id: 'banner_etoiles',
    slot: 'banner',
    title: 'Ciel du Monde des Mots',
    description: 'Lanterne dorée et ciel étoilé de la bibliothèque.',
    unlockRequirementLabel: 'Obtenir 25 Étoiles SAVIA',
    requiredStars: 25,
    accentColor: '#6256D9',
  },
  {
    id: 'banner_carthage',
    slot: 'banner',
    title: 'Horizon Méditerranéen',
    description: 'Vue ensoleillée du Village des Explorateurs.',
    unlockRequirementLabel: 'Badge Champion de la régularité ou 50 Étoiles',
    requiredStars: 50,
    requiredBadgeCode: 'champion_regularite',
    accentColor: '#46C7A5',
  },
];

const SEED_WORLDS: Array<Omit<GamificationWorldDef, 'id'>> = [
  {
    worldKey: 'monde_des_mots',
    title: 'Monde des mots',
    subtitle: 'Français et lecture',
    description:
      'Explore la bibliothèque flottante, apprivoise les sons, lis des histoires et enrichis ton vocabulaire.',
    subjectCodesJson: ['francais'],
    imageUrl: '/src/assets/images/world_monde_des_mots_1797601773370.jpg',
    accentColor: '#6256D9',
    rewardFocus: 'Plumes de lecture & cartes contes',
    orderIndex: 1,
    active: true,
  },
  {
    worldKey: 'royaume_nombres',
    title: 'Royaume des nombres',
    subtitle: 'Mathématiques',
    description:
      'Traverse les ponts de calcul, construis avec les formes géométriques et résous des énigmes pas à pas.',
    subjectCodesJson: ['maths'],
    imageUrl: '/src/assets/images/world_royaume_nombres_1797601774371.jpg',
    accentColor: '#FFB84D',
    rewardFocus: 'Jetons tangram & trophées de logique',
    orderIndex: 2,
    active: true,
  },
  {
    worldKey: 'planete_decouverte',
    title: 'Planète découverte',
    subtitle: 'Sciences et questionner le monde',
    description:
      'Observe les plantes, le corps humain, la matière et les étoiles depuis l’observatoire botanique.',
    subjectCodesJson: ['qlm'],
    imageUrl: '/src/assets/images/world_planete_decouverte_1797601773812.jpg',
    accentColor: '#46C7A5',
    rewardFocus: 'Loupes de savant & herbiers illustrés',
    orderIndex: 3,
    active: true,
  },
  {
    worldKey: 'village_explorateurs',
    title: 'Village des explorateurs',
    subtitle: 'Histoire, géographie et citoyenneté',
    description:
      'Voyage entre Carthage, la Méditerranée et les repères du temps tout en cultivant le vivre-ensemble.',
    subjectCodesJson: ['emc'],
    imageUrl: '/src/assets/images/world_village_explorateurs_1797601776175.jpg',
    accentColor: '#FF7185',
    rewardFocus: 'Boussoles dorées & cartes patrimoine',
    orderIndex: 4,
    active: true,
  },
  {
    worldKey: 'atelier_creatif',
    title: 'Atelier créatif',
    subtitle: 'Arts et langues',
    description:
      'Chante en plusieurs langues, compose avec les couleurs et développe ton oreille musicale dans la cabane.',
    subjectCodesJson: ['arts', 'langues'],
    imageUrl: '/src/assets/images/world_atelier_creatif_1797601775570.jpg',
    accentColor: '#7C3AED',
    rewardFocus: 'Pinceaux d’or & notes polyglottes',
    orderIndex: 5,
    active: true,
  },
];

const SEED_BADGES = [
  {
    code: 'champion_lecture',
    title: 'Champion de lecture',
    description: 'Découvrir et réussir 2 notions en Français ou lecture dans le Monde des mots.',
    category: 'lecture',
    conditionType: 'subject_lessons',
    conditionTarget: 'francais',
    conditionValue: 2,
    worldKey: 'monde_des_mots',
    visualKey: 'book_star',
    accentColor: '#6256D9',
    rewardStars: 12,
    active: true,
  },
  {
    code: 'explorateur_nombres',
    title: 'Explorateur des nombres',
    description: 'Valider 2 étapes de numération ou géométrie dans le Royaume des nombres.',
    category: 'nombres',
    conditionType: 'subject_lessons',
    conditionTarget: 'maths',
    conditionValue: 2,
    worldKey: 'royaume_nombres',
    visualKey: 'compass_math',
    accentColor: '#FFB84D',
    rewardStars: 12,
    active: true,
  },
  {
    code: 'as_calcul',
    title: 'As du calcul',
    description: 'Réaliser 5 exercices ou missions de calcul avec application et méthode.',
    category: 'calcul',
    conditionType: 'maths_calc',
    conditionTarget: 'maths',
    conditionValue: 5,
    worldKey: 'royaume_nombres',
    visualKey: 'abacus_crown',
    accentColor: '#F59E0B',
    rewardStars: 15,
    active: true,
  },
  {
    code: 'curieux_sciences',
    title: 'Curieux des sciences',
    description: 'Compléter 2 découvertes sur le vivant, le temps ou la matière sur Planète découverte.',
    category: 'sciences',
    conditionType: 'subject_lessons',
    conditionTarget: 'qlm',
    conditionValue: 2,
    worldKey: 'planete_decouverte',
    visualKey: 'leaf_telescope',
    accentColor: '#46C7A5',
    rewardStars: 12,
    active: true,
  },
  {
    code: 'champion_regularite',
    title: 'Champion de la régularité',
    description: 'Revenir apprendre sur 3 jours différents avec douceur et régularité.',
    category: 'regularite',
    conditionType: 'streak_days',
    conditionTarget: 'all',
    conditionValue: 3,
    worldKey: 'village_explorateurs',
    visualKey: 'calendar_flame',
    accentColor: '#FF7185',
    rewardStars: 15,
    active: true,
  },
  {
    code: 'perseverance_exceptionnelle',
    title: 'Persévérance exceptionnelle',
    description: 'Transformer 2 difficultés ou erreurs en progrès grâce à l’entraînement et au tuteur.',
    category: 'perseverance',
    conditionType: 'effort_recoveries',
    conditionTarget: 'all',
    conditionValue: 2,
    worldKey: 'atelier_creatif',
    visualKey: 'heart_medal',
    accentColor: '#7C3AED',
    rewardStars: 18,
    active: true,
  },
];

const SEED_MISSIONS = [
  {
    code: 'mission_read_cp',
    gradeCode: 'CP',
    worldKey: 'monde_des_mots',
    subjectCode: 'francais',
    title: 'Lire un petit texte et repérer les sons',
    description: 'Ouvre une leçon de lecture du Monde des mots et lis à voix haute avec Savi/Savia.',
    missionType: 'reading',
    targetCount: 1,
    rewardStars: 8,
    lessonSlug: 'cp-fr-p1-son-a',
    active: true,
  },
  {
    code: 'mission_calc_cp',
    gradeCode: 'CP',
    worldKey: 'royaume_nombres',
    subjectCode: 'maths',
    title: 'Résoudre cinq calculs doux',
    description: 'Pratique 5 additions ou comparaisons jusqu’à 20, sans chronomètre.',
    missionType: 'calculation',
    targetCount: 5,
    rewardStars: 10,
    lessonSlug: 'cp-math-p1-nombres-20',
    active: true,
  },
  {
    code: 'mission_disc_cp',
    gradeCode: 'CP',
    worldKey: 'planete_decouverte',
    subjectCode: 'qlm',
    title: 'Découvrir une nouvelle notion du vivant',
    description: 'Explore une étape de Planète découverte sur les végétaux ou le corps humain.',
    missionType: 'discovery',
    targetCount: 1,
    rewardStars: 8,
    lessonSlug: 'cp-qlm-p1-vivant',
    active: true,
  },
  {
    code: 'mission_read_all',
    gradeCode: 'ALL',
    worldKey: 'monde_des_mots',
    subjectCode: 'francais',
    title: 'Lire un petit texte avec attention',
    description: 'Complète une lecture guidée ou une activité de compréhension en Français.',
    missionType: 'reading',
    targetCount: 1,
    rewardStars: 8,
    lessonSlug: '',
    active: true,
  },
  {
    code: 'mission_calc_all',
    gradeCode: 'ALL',
    worldKey: 'royaume_nombres',
    subjectCode: 'maths',
    title: 'Résoudre cinq calculs adaptés',
    description: 'Effectue 5 exercices de calcul ou logique à ton rythme dans le Royaume des nombres.',
    missionType: 'calculation',
    targetCount: 5,
    rewardStars: 10,
    lessonSlug: '',
    active: true,
  },
  {
    code: 'mission_disc_all',
    gradeCode: 'ALL',
    worldKey: 'planete_decouverte',
    subjectCode: 'qlm',
    title: 'Découvrir une nouvelle notion',
    description: 'Explore une notion scientifique, citoyenne ou artistique de ton programme.',
    missionType: 'discovery',
    targetCount: 1,
    rewardStars: 8,
    lessonSlug: '',
    active: true,
  },
  {
    code: 'mission_explore_village',
    gradeCode: 'ALL',
    worldKey: 'village_explorateurs',
    subjectCode: 'emc',
    title: 'Observer les repères et le vivre-ensemble',
    description: 'Réalise une activité citoyenne ou de repérage dans le Village des explorateurs.',
    missionType: 'discovery',
    targetCount: 1,
    rewardStars: 8,
    lessonSlug: '',
    active: true,
  },
  {
    code: 'mission_atelier_langues',
    gradeCode: 'ALL',
    worldKey: 'atelier_creatif',
    subjectCode: 'arts',
    title: 'Créer ou écouter une comptine multilingue',
    description: 'Complète une activité de l’Atelier créatif en arts ou langues vivantes.',
    missionType: 'discovery',
    targetCount: 1,
    rewardStars: 8,
    lessonSlug: '',
    active: true,
  },
];

const SEED_CHALLENGES = [
  {
    code: 'challenge_foret_savoir',
    title: 'Défi collectif : 500 Étoiles pour planter la forêt SAVIA',
    description:
      'Chaque effort personnel et chaque mission terminée fait pousser ensemble les arbres de Planète Découverte — sans classement individuel.',
    worldKey: 'planete_decouverte',
    targetStars: 500,
    currentStars: 185,
    contributorsCount: 38,
    active: true,
  },
  {
    code: 'challenge_bibliotheque_soleil',
    title: 'Défi collectif : 300 lectures partagées',
    description:
      'Tous les élèves du CP au CM2 remplissent ensemble les rayonnages lumineux du Monde des mots.',
    worldKey: 'monde_des_mots',
    targetStars: 300,
    currentStars: 122,
    contributorsCount: 29,
    active: true,
  },
];

let seededGamification = false;

export async function ensureGamificationSeeded() {
  if (seededGamification) return;

  const existingWorlds = await db.select().from(gamificationWorlds).limit(1);
  if (existingWorlds.length === 0) {
    await db.insert(gamificationWorlds).values(SEED_WORLDS).onConflictDoNothing();
  }

  const existingBadges = await db.select().from(gamificationBadges).limit(1);
  if (existingBadges.length === 0) {
    await db.insert(gamificationBadges).values(SEED_BADGES).onConflictDoNothing();
  }

  const existingMissions = await db.select().from(gamificationMissions).limit(1);
  if (existingMissions.length === 0) {
    await db.insert(gamificationMissions).values(SEED_MISSIONS).onConflictDoNothing();
  }

  const existingChallenges = await db.select().from(collectiveChallenges).limit(1);
  if (existingChallenges.length === 0) {
    await db.insert(collectiveChallenges).values(SEED_CHALLENGES).onConflictDoNothing();
  }

  seededGamification = true;
}

export function subjectToWorldKey(subjectCode: string): SaviaWorldKey {
  const s = subjectCode.toLowerCase();
  if (s.includes('math')) return 'royaume_nombres';
  if (s.includes('qlm') || s.includes('science') || s.includes('monde')) return 'planete_decouverte';
  if (s.includes('emc') || s.includes('hist') || s.includes('geo')) return 'village_explorateurs';
  if (s.includes('art') || s.includes('lang') || s.includes('en') || s.includes('ar')) {
    return 'atelier_creatif';
  }
  return 'monde_des_mots';
}

export async function getOrCreateStudentGamificationProfile(userId: number) {
  await ensureGamificationSeeded();
  const existing = await db.query.studentGamificationProfiles.findFirst({
    where: eq(studentGamificationProfiles.userId, userId),
  });
  const today = getTodayIsoDate();

  if (existing) {
    // Check daily regularity progression once per calendar day
    if (existing.lastActiveDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      const nextRegularity =
        existing.lastActiveDate === yesterday
          ? existing.regularityDays + 1
          : existing.lastActiveDate
            ? existing.regularityDays + 1
            : 1;
      const [updated] = await db
        .update(studentGamificationProfiles)
        .set({
          lastActiveDate: today,
          regularityDays: nextRegularity,
          updatedAt: new Date(),
        })
        .where(eq(studentGamificationProfiles.userId, userId))
        .returning();

      // Award daily regularity star idempotently
      await awardSaviaStars(userId, {
        awardKey: `regularity-${today}`,
        reasonType: 'regularity',
        starsDelta: 3,
        worldKey: existing.activeWorldKey as SaviaWorldKey,
        label: `Régularité quotidienne (${today})`,
      });
      return updated;
    }
    return existing;
  }

  const [created] = await db
    .insert(studentGamificationProfiles)
    .values({
      userId,
      saviaStars: 6,
      lifetimeStarsEarned: 6,
      regularityDays: 1,
      lastActiveDate: today,
      activeWorldKey: 'monde_des_mots',
      equippedFrame: 'frame_classic',
      equippedAccessory: 'acc_none',
      equippedBanner: 'banner_ivoire',
      unlockedCosmeticsJson: ['frame_classic', 'acc_none', 'banner_ivoire'],
    })
    .returning();

  await db
    .insert(studentStarLedger)
    .values({
      userId,
      awardKey: 'welcome-savia-stars',
      reasonType: 'progress',
      starsDelta: 6,
      worldKey: 'monde_des_mots',
      label: 'Bienvenue dans l’univers SAVIA',
    })
    .onConflictDoNothing();

  return created;
}

/**
 * Attribution idempotente des Étoiles SAVIA :
 * La contrainte unique (user_id, award_key) garantit côté PostgreSQL l'absence de double attribution.
 */
export async function awardSaviaStars(
  userId: number,
  params: {
    awardKey: string;
    reasonType: StarReasonType;
    starsDelta: number;
    worldKey?: SaviaWorldKey;
    label: string;
  },
): Promise<{ awarded: boolean; starsAdded: number }> {
  const safeDelta = Math.max(1, Math.min(50, Math.round(params.starsDelta)));
  const inserted = await db
    .insert(studentStarLedger)
    .values({
      userId,
      awardKey: params.awardKey,
      reasonType: params.reasonType,
      starsDelta: safeDelta,
      worldKey: params.worldKey || 'monde_des_mots',
      label: params.label.slice(0, 140),
    })
    .onConflictDoNothing({
      target: [studentStarLedger.userId, studentStarLedger.awardKey],
    })
    .returning();

  if (inserted.length === 0) {
    return { awarded: false, starsAdded: 0 };
  }

  await db
    .update(studentGamificationProfiles)
    .set({
      saviaStars: sql`${studentGamificationProfiles.saviaStars} + ${safeDelta}`,
      lifetimeStarsEarned: sql`${studentGamificationProfiles.lifetimeStarsEarned} + ${safeDelta}`,
      updatedAt: new Date(),
    })
    .where(eq(studentGamificationProfiles.userId, userId));

  return { awarded: true, starsAdded: safeDelta };
}

async function computeBadgeProgressForUser(userId: number) {
  const [profile, progressRows, ledgerRows, assessRows, missionRows] = await Promise.all([
    getOrCreateStudentGamificationProfile(userId),
    db.select().from(learningProgress).where(eq(learningProgress.studentUserId, userId)),
    db.select().from(studentStarLedger).where(eq(studentStarLedger.userId, userId)),
    db.select().from(assessments).where(eq(assessments.studentUserId, userId)),
    db.select().from(studentDailyMissions).where(eq(studentDailyMissions.userId, userId)),
  ]);

  const bySubject: Record<string, number> = {};
  for (const row of progressRows) {
    if (row.attemptsCount > 0 || row.status === 'mastered') {
      const key = row.subjectCode.toLowerCase();
      bySubject[key] = (bySubject[key] || 0) + 1;
    }
  }

  const mathsCalcAttempts =
    progressRows
      .filter((r) => r.subjectCode.toLowerCase().includes('math'))
      .reduce((acc, r) => acc + Math.max(0, r.attemptsCount), 0) +
    ledgerRows.filter((l) => l.worldKey === 'royaume_nombres' && l.reasonType === 'exercise').length;

  const effortRecoveries =
    ledgerRows.filter((l) => l.reasonType === 'effort').length +
    progressRows.filter((r) => r.wrongAttemptsCount > 0 && r.consecutiveSuccesses >= 1).length;

  const completedMissionsTotal = missionRows.filter((m) => m.completed).length;

  return {
    profile,
    bySubject,
    mathsCalcAttempts,
    effortRecoveries,
    completedMissionsTotal,
    assessmentsCount: assessRows.length,
  };
}

/**
 * Vérification stricte côté serveur de toutes les conditions d'obtention de badges.
 */
export async function evaluateAndAwardBadges(userId: number) {
  await ensureGamificationSeeded();
  const [allBadges, existingUnlocked, metrics] = await Promise.all([
    db.select().from(gamificationBadges).where(eq(gamificationBadges.active, true)),
    db.select().from(studentBadges).where(eq(studentBadges.userId, userId)),
    computeBadgeProgressForUser(userId),
  ]);

  const unlockedSet = new Set(existingUnlocked.map((b) => b.badgeCode));
  const newlyUnlocked: string[] = [];

  for (const badge of allBadges) {
    let current = 0;
    if (badge.conditionType === 'subject_lessons') {
      current = metrics.bySubject[badge.conditionTarget.toLowerCase()] || 0;
    } else if (badge.conditionType === 'maths_calc') {
      current = metrics.mathsCalcAttempts;
    } else if (badge.conditionType === 'streak_days') {
      current = metrics.profile.regularityDays;
    } else if (badge.conditionType === 'effort_recoveries') {
      current = metrics.effortRecoveries;
    } else if (badge.conditionType === 'total_stars') {
      current = metrics.profile.lifetimeStarsEarned;
    } else if (badge.conditionType === 'missions_completed') {
      current = metrics.completedMissionsTotal;
    }

    if (current >= badge.conditionValue && !unlockedSet.has(badge.code)) {
      const inserted = await db
        .insert(studentBadges)
        .values({
          userId,
          badgeCode: badge.code,
        })
        .onConflictDoNothing({
          target: [studentBadges.userId, studentBadges.badgeCode],
        })
        .returning();

      if (inserted.length > 0) {
        newlyUnlocked.push(badge.title);
        await awardSaviaStars(userId, {
          awardKey: `badge-unlock-${badge.code}`,
          reasonType: 'badge',
          starsDelta: badge.rewardStars,
          worldKey: badge.worldKey as SaviaWorldKey,
          label: `Badge débloqué : ${badge.title}`,
        });
      }
    }
  }

  // Sync milestone cosmetics unlocked organically (zero compulsive purchasing)
  const refreshedProfile = await getOrCreateStudentGamificationProfile(userId);
  const refreshedBadges = await db
    .select()
    .from(studentBadges)
    .where(eq(studentBadges.userId, userId));
  const badgeCodes = new Set(refreshedBadges.map((b) => b.badgeCode));

  const nextCosmetics = new Set(refreshedProfile.unlockedCosmeticsJson || ['frame_classic', 'acc_none', 'banner_ivoire']);
  for (const item of COSMETIC_CATALOG) {
    if (
      refreshedProfile.lifetimeStarsEarned >= item.requiredStars ||
      (item.requiredBadgeCode && badgeCodes.has(item.requiredBadgeCode))
    ) {
      nextCosmetics.add(item.id);
    }
  }

  await db
    .update(studentGamificationProfiles)
    .set({
      unlockedCosmeticsJson: Array.from(nextCosmetics),
      updatedAt: new Date(),
    })
    .where(eq(studentGamificationProfiles.userId, userId));

  return newlyUnlocked;
}

/**
 * Génère et renouvelle 3 missions quotidiennes adaptées au niveau et aux progrès de l'élève.
 */
export async function getOrGenerateDailyMissions(userId: number, gradeCode: string) {
  await ensureGamificationSeeded();
  const today = getTodayIsoDate();

  const existing = await db
    .select()
    .from(studentDailyMissions)
    .where(
      and(
        eq(studentDailyMissions.userId, userId),
        eq(studentDailyMissions.missionDate, today),
      ),
    )
    .orderBy(asc(studentDailyMissions.slotIndex));

  const templates = await db
    .select()
    .from(gamificationMissions)
    .where(eq(gamificationMissions.active, true));

  if (existing.length < 3 && templates.length > 0) {
    const progressRows = await db
      .select()
      .from(learningProgress)
      .where(eq(learningProgress.studentUserId, userId));

    // Identify subjects where the student needs practice or hasn't mastered yet
    const weakSubjects = new Set(
      progressRows
        .filter((p) => p.needsRemediation || p.masteryScore < 75)
        .map((p) => p.subjectCode.toLowerCase()),
    );

    const matchingGrade = templates.filter(
      (t) => t.gradeCode === gradeCode || t.gradeCode === 'ALL',
    );
    const pool = matchingGrade.length >= 3 ? matchingGrade : templates;

    // Pick 3 distinct missions prioritizing reading + calculation + discovery/weak subject
    const picked: typeof templates = [];
    const pickOne = (pred: (m: (typeof templates)[number]) => boolean) => {
      const candidate =
        pool.find((m) => pred(m) && !picked.some((p) => p.code === m.code)) ||
        pool.find((m) => !picked.some((p) => p.code === m.code));
      if (candidate) picked.push(candidate);
    };

    pickOne((m) => m.missionType === 'reading' || weakSubjects.has('francais'));
    pickOne((m) => m.missionType === 'calculation' || weakSubjects.has('maths'));
    pickOne((m) => m.missionType === 'discovery' || weakSubjects.has(m.subjectCode));

    for (let i = 0; i < picked.length; i++) {
      const slot = i + 1;
      const tpl = picked[i];
      await db
        .insert(studentDailyMissions)
        .values({
          userId,
          missionDate: today,
          slotIndex: slot,
          missionCode: tpl.code,
          gradeCode,
          progressCount: 0,
          targetCount: tpl.targetCount,
          completed: false,
          starsClaimed: false,
        })
        .onConflictDoNothing({
          target: [
            studentDailyMissions.userId,
            studentDailyMissions.missionDate,
            studentDailyMissions.slotIndex,
          ],
        });
    }
  }

  const finalRows = await db
    .select()
    .from(studentDailyMissions)
    .where(
      and(
        eq(studentDailyMissions.userId, userId),
        eq(studentDailyMissions.missionDate, today),
      ),
    )
    .orderBy(asc(studentDailyMissions.slotIndex));

  const templateMap = new Map(templates.map((t) => [t.code, t]));
  return finalRows.map((row): DailyMissionView => {
    const tpl = templateMap.get(row.missionCode);
    return {
      id: row.id,
      missionDate: row.missionDate,
      slotIndex: row.slotIndex,
      missionCode: row.missionCode,
      gradeCode: row.gradeCode,
      worldKey: (tpl?.worldKey as SaviaWorldKey) || 'monde_des_mots',
      subjectCode: tpl?.subjectCode || 'francais',
      title: tpl?.title || 'Mission SAVIA du jour',
      description: tpl?.description || 'Avance à ton rythme sur une activité adaptée.',
      missionType: tpl?.missionType || 'discovery',
      progressCount: row.progressCount,
      targetCount: row.targetCount,
      rewardStars: tpl?.rewardStars || 8,
      lessonSlug: tpl?.lessonSlug || null,
      completed: row.completed,
      starsClaimed: row.starsClaimed,
    };
  });
}

export async function recordGamificationActivity(
  userId: number,
  payload: {
    eventKey: string;
    reasonType: StarReasonType;
    subjectCode: string;
    gradeCode: string;
    label: string;
    stepsCompleted?: number;
  },
) {
  await getOrCreateStudentGamificationProfile(userId);
  const worldKey = subjectToWorldKey(payload.subjectCode);
  const baseStars =
    payload.reasonType === 'effort'
      ? 5
      : payload.reasonType === 'comprehension'
        ? 6
        : payload.reasonType === 'challenge'
          ? 7
          : payload.reasonType === 'progress'
            ? 5
            : 4;

  const starRes = await awardSaviaStars(userId, {
    awardKey: payload.eventKey,
    reasonType: payload.reasonType,
    starsDelta: baseStars,
    worldKey,
    label: payload.label,
  });

  // Advance matching daily missions server-side
  const missions = await getOrGenerateDailyMissions(userId, payload.gradeCode);
  const stepIncrement = Math.max(1, payload.stepsCompleted ?? 1);
  const completedMissionsNow: string[] = [];

  for (const m of missions) {
    if (m.completed) continue;
    const matchesSubject =
      m.subjectCode === payload.subjectCode ||
      m.worldKey === worldKey ||
      (payload.reasonType === 'comprehension' && m.missionType === 'discovery');

    if (matchesSubject) {
      const nextProgress = Math.min(m.targetCount, m.progressCount + stepIncrement);
      const isNowDone = nextProgress >= m.targetCount;
      await db
        .update(studentDailyMissions)
        .set({
          progressCount: nextProgress,
          completed: isNowDone,
          starsClaimed: isNowDone,
          completedAt: isNowDone ? new Date() : null,
        })
        .where(eq(studentDailyMissions.id, m.id));

      if (isNowDone) {
        await awardSaviaStars(userId, {
          awardKey: `daily-mission-${m.missionDate}-${m.missionCode}`,
          reasonType: 'mission',
          starsDelta: m.rewardStars,
          worldKey: m.worldKey,
          label: `Mission quotidienne réussie : ${m.title}`,
        });
        completedMissionsNow.push(m.title);
      }
    }
  }

  // Contribute organically to active collective challenges when new stars were awarded
  if (starRes.awarded) {
    await db
      .update(collectiveChallenges)
      .set({
        currentStars: sql`LEAST(${collectiveChallenges.targetStars}, ${collectiveChallenges.currentStars} + ${starRes.starsAdded})`,
      })
      .where(eq(collectiveChallenges.active, true));
  }

  const newlyUnlockedBadges = await evaluateAndAwardBadges(userId);
  const dashboard = await getGamificationDashboard(userId, payload.gradeCode);

  return {
    awarded: starRes.awarded,
    starsAdded: starRes.starsAdded,
    completedMissionsNow,
    newlyUnlockedBadges,
    dashboard,
  };
}

export async function equipStudentCosmetic(
  userId: number,
  params: { cosmeticId?: string; activeWorldKey?: SaviaWorldKey },
) {
  const profile = await getOrCreateStudentGamificationProfile(userId);
  const unlockedSet = new Set(profile.unlockedCosmeticsJson || ['frame_classic', 'acc_none', 'banner_ivoire']);

  const updates: Partial<typeof studentGamificationProfiles.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (params.activeWorldKey) {
    updates.activeWorldKey = params.activeWorldKey;
  }

  if (params.cosmeticId) {
    const item = COSMETIC_CATALOG.find((c) => c.id === params.cosmeticId);
    if (!item) {
      throw new Error('Élément de personnalisation introuvable.');
    }
    if (!unlockedSet.has(item.id)) {
      throw new Error(`Cet élément se débloque à ${item.requiredStars} Étoiles SAVIA (sans achat requis).`);
    }
    if (item.slot === 'frame') updates.equippedFrame = item.id;
    if (item.slot === 'accessory') updates.equippedAccessory = item.id;
    if (item.slot === 'banner') updates.equippedBanner = item.id;
  }

  await db
    .update(studentGamificationProfiles)
    .set(updates)
    .where(eq(studentGamificationProfiles.userId, userId));

  return getGamificationDashboard(userId);
}

export async function getGamificationDashboard(
  userId: number,
  gradeOverride?: string,
): Promise<GamificationDashboardData> {
  await ensureGamificationSeeded();

  const [studentRow, profile, worldsRows, badgeDefs, studentBadgeRows, challengesRows, ledgerRows] =
    await Promise.all([
      db.query.studentProfiles.findFirst({ where: eq(studentProfiles.userId, userId) }),
      getOrCreateStudentGamificationProfile(userId),
      db
        .select()
        .from(gamificationWorlds)
        .where(eq(gamificationWorlds.active, true))
        .orderBy(asc(gamificationWorlds.orderIndex)),
      db.select().from(gamificationBadges).where(eq(gamificationBadges.active, true)),
      db.select().from(studentBadges).where(eq(studentBadges.userId, userId)),
      db.select().from(collectiveChallenges).where(eq(collectiveChallenges.active, true)),
      db
        .select()
        .from(studentStarLedger)
        .where(eq(studentStarLedger.userId, userId))
        .orderBy(desc(studentStarLedger.createdAt))
        .limit(12),
    ]);

  const gradeCode = gradeOverride || studentRow?.gradeCode || 'CP';
  const dailyMissions = await getOrGenerateDailyMissions(userId, gradeCode);
  const metrics = await computeBadgeProgressForUser(userId);
  const unlockedBadgeMap = new Map(studentBadgeRows.map((b) => [b.badgeCode, b.unlockedAt]));

  const badges: GamificationBadgeView[] = badgeDefs.map((b) => {
    let progressCurrent = 0;
    if (b.conditionType === 'subject_lessons') {
      progressCurrent = metrics.bySubject[b.conditionTarget.toLowerCase()] || 0;
    } else if (b.conditionType === 'maths_calc') {
      progressCurrent = metrics.mathsCalcAttempts;
    } else if (b.conditionType === 'streak_days') {
      progressCurrent = profile.regularityDays;
    } else if (b.conditionType === 'effort_recoveries') {
      progressCurrent = metrics.effortRecoveries;
    } else if (b.conditionType === 'total_stars') {
      progressCurrent = profile.lifetimeStarsEarned;
    } else if (b.conditionType === 'missions_completed') {
      progressCurrent = metrics.completedMissionsTotal;
    }

    const unlockedAt = unlockedBadgeMap.get(b.code) || null;
    return {
      id: b.id,
      code: b.code,
      title: b.title,
      description: b.description,
      category: b.category,
      conditionType: b.conditionType,
      conditionTarget: b.conditionTarget,
      conditionValue: b.conditionValue,
      worldKey: b.worldKey as SaviaWorldKey,
      visualKey: b.visualKey,
      accentColor: b.accentColor,
      rewardStars: b.rewardStars,
      unlocked: Boolean(unlockedAt),
      unlockedAt: unlockedAt ? unlockedAt.toISOString() : null,
      progressCurrent: Math.min(b.conditionValue, progressCurrent),
      progressTarget: b.conditionValue,
    };
  });

  const unlockedCosmeticsSet = new Set(
    profile.unlockedCosmeticsJson || ['frame_classic', 'acc_none', 'banner_ivoire'],
  );
  const cosmetics: CosmeticItemDef[] = COSMETIC_CATALOG.map((c) => {
    const unlocked =
      unlockedCosmeticsSet.has(c.id) ||
      profile.lifetimeStarsEarned >= c.requiredStars ||
      (Boolean(c.requiredBadgeCode) && unlockedBadgeMap.has(c.requiredBadgeCode!));
    const equipped =
      (c.slot === 'frame' && profile.equippedFrame === c.id) ||
      (c.slot === 'accessory' && profile.equippedAccessory === c.id) ||
      (c.slot === 'banner' && profile.equippedBanner === c.id);
    return { ...c, unlocked, equipped };
  });

  const collectiveViews: CollectiveChallengeView[] = challengesRows.map((ch) => ({
    id: ch.id,
    code: ch.code,
    title: ch.title,
    description: ch.description,
    worldKey: ch.worldKey as SaviaWorldKey,
    targetStars: ch.targetStars,
    currentStars: ch.currentStars,
    contributorsCount: ch.contributorsCount,
    percentComplete: Math.min(100, Math.round((ch.currentStars / Math.max(1, ch.targetStars)) * 100)),
  }));

  const recentStarsLedger: StarLedgerEntryView[] = ledgerRows.map((l) => ({
    id: l.id,
    reasonType: l.reasonType as StarReasonType,
    starsDelta: l.starsDelta,
    worldKey: l.worldKey,
    label: l.label,
    createdAt: l.createdAt.toISOString(),
  }));

  return {
    gradeCode,
    saviaStars: profile.saviaStars,
    lifetimeStarsEarned: profile.lifetimeStarsEarned,
    regularityDays: profile.regularityDays,
    activeWorldKey: profile.activeWorldKey as SaviaWorldKey,
    equippedFrame: profile.equippedFrame,
    equippedAccessory: profile.equippedAccessory,
    equippedBanner: profile.equippedBanner,
    worlds: worldsRows.map((w) => ({
      ...w,
      worldKey: w.worldKey as SaviaWorldKey,
    })),
    badges,
    dailyMissions,
    cosmetics,
    collectiveChallenges: collectiveViews,
    recentStarsLedger,
    personalMilestones: [
      {
        id: 'ms_stars_30',
        title: 'Collectionner 30 Étoiles SAVIA',
        current: Math.min(30, profile.lifetimeStarsEarned),
        target: 30,
        completed: profile.lifetimeStarsEarned >= 30,
      },
      {
        id: 'ms_badges_3',
        title: 'Débloquer 3 badges SAVIA',
        current: Math.min(3, badges.filter((b) => b.unlocked).length),
        target: 3,
        completed: badges.filter((b) => b.unlocked).length >= 3,
      },
      {
        id: 'ms_regularity_5',
        title: 'Apprendre 5 jours à son rythme',
        current: Math.min(5, profile.regularityDays),
        target: 5,
        completed: profile.regularityDays >= 5,
      },
    ],
    privacyGuarantee:
      'Aucun classement individuel ni score scolaire n’est publié. Seuls vos défis personnels et les objectifs collectifs anonymisés sont affichés.',
  };
}

export async function getPublicUniversePreview(gradeCode = 'CP'): Promise<GamificationDashboardData> {
  await ensureGamificationSeeded();
  const [worldsRows, badgeDefs, missionTemplates, challengesRows] = await Promise.all([
    db
      .select()
      .from(gamificationWorlds)
      .where(eq(gamificationWorlds.active, true))
      .orderBy(asc(gamificationWorlds.orderIndex)),
    db.select().from(gamificationBadges).where(eq(gamificationBadges.active, true)),
    db.select().from(gamificationMissions).where(eq(gamificationMissions.active, true)),
    db.select().from(collectiveChallenges).where(eq(collectiveChallenges.active, true)),
  ]);

  const gradePool = missionTemplates.filter((m) => m.gradeCode === gradeCode || m.gradeCode === 'ALL');
  const today = getTodayIsoDate();

  return {
    gradeCode,
    saviaStars: 0,
    lifetimeStarsEarned: 0,
    regularityDays: 1,
    activeWorldKey: 'monde_des_mots',
    equippedFrame: 'frame_classic',
    equippedAccessory: 'acc_none',
    equippedBanner: 'banner_ivoire',
    worlds: worldsRows.map((w) => ({
      ...w,
      worldKey: w.worldKey as SaviaWorldKey,
    })),
    badges: badgeDefs.map((b) => ({
      id: b.id,
      code: b.code,
      title: b.title,
      description: b.description,
      category: b.category,
      conditionType: b.conditionType,
      conditionTarget: b.conditionTarget,
      conditionValue: b.conditionValue,
      worldKey: b.worldKey as SaviaWorldKey,
      visualKey: b.visualKey,
      accentColor: b.accentColor,
      rewardStars: b.rewardStars,
      unlocked: false,
      unlockedAt: null,
      progressCurrent: 0,
      progressTarget: b.conditionValue,
    })),
    dailyMissions: gradePool.slice(0, 3).map((m, i) => ({
      id: m.id,
      missionDate: today,
      slotIndex: i + 1,
      missionCode: m.code,
      gradeCode,
      worldKey: m.worldKey as SaviaWorldKey,
      subjectCode: m.subjectCode,
      title: m.title,
      description: m.description,
      missionType: m.missionType,
      progressCount: 0,
      targetCount: m.targetCount,
      rewardStars: m.rewardStars,
      lessonSlug: m.lessonSlug || null,
      completed: false,
      starsClaimed: false,
    })),
    cosmetics: COSMETIC_CATALOG.map((c) => ({
      ...c,
      unlocked: c.requiredStars === 0,
      equipped: c.requiredStars === 0,
    })),
    collectiveChallenges: challengesRows.map((ch) => ({
      id: ch.id,
      code: ch.code,
      title: ch.title,
      description: ch.description,
      worldKey: ch.worldKey as SaviaWorldKey,
      targetStars: ch.targetStars,
      currentStars: ch.currentStars,
      contributorsCount: ch.contributorsCount,
      percentComplete: Math.min(100, Math.round((ch.currentStars / Math.max(1, ch.targetStars)) * 100)),
    })),
    recentStarsLedger: [],
    personalMilestones: [
      { id: 'ms_stars_30', title: 'Collectionner 30 Étoiles SAVIA', current: 0, target: 30, completed: false },
      { id: 'ms_badges_3', title: 'Débloquer 3 badges SAVIA', current: 0, target: 3, completed: false },
    ],
    privacyGuarantee:
      'Aucun classement individuel ni score scolaire n’est publié. Connecte ton compte pour synchroniser tes Étoiles SAVIA entre tous tes appareils.',
  };
}

// ==================== ADMINISTRATION DES BADGES, MISSIONS & DÉFIS ====================

export async function getGamificationAdminOverview() {
  await ensureGamificationSeeded();
  const [worlds, badges, missions, challenges] = await Promise.all([
    db.select().from(gamificationWorlds).orderBy(asc(gamificationWorlds.orderIndex)),
    db.select().from(gamificationBadges).orderBy(asc(gamificationBadges.id)),
    db.select().from(gamificationMissions).orderBy(asc(gamificationMissions.id)),
    db.select().from(collectiveChallenges).orderBy(asc(collectiveChallenges.id)),
  ]);
  return { worlds, badges, missions, challenges };
}

export async function upsertBadgeAdmin(
  actorUserId: number,
  payload: {
    code: string;
    title: string;
    description: string;
    category: string;
    conditionType: string;
    conditionTarget: string;
    conditionValue: number;
    worldKey: string;
    visualKey: string;
    accentColor: string;
    rewardStars: number;
    active: boolean;
  },
) {
  await db
    .insert(gamificationBadges)
    .values(payload)
    .onConflictDoUpdate({
      target: gamificationBadges.code,
      set: {
        title: payload.title,
        description: payload.description,
        category: payload.category,
        conditionType: payload.conditionType,
        conditionTarget: payload.conditionTarget,
        conditionValue: payload.conditionValue,
        worldKey: payload.worldKey,
        visualKey: payload.visualKey,
        accentColor: payload.accentColor,
        rewardStars: payload.rewardStars,
        active: payload.active,
      },
    });

  await db.insert(auditLogs).values({
    actorUserId,
    action: 'GAMIFICATION_BADGE_UPSERT',
    targetType: 'gamification_badge',
    targetId: payload.code,
    details: `Badge "${payload.title}" (${payload.conditionType}:${payload.conditionValue})`,
  });
}

export async function upsertMissionAdmin(
  actorUserId: number,
  payload: {
    code: string;
    gradeCode: string;
    worldKey: string;
    subjectCode: string;
    title: string;
    description: string;
    missionType: string;
    targetCount: number;
    rewardStars: number;
    lessonSlug: string;
    active: boolean;
  },
) {
  await db
    .insert(gamificationMissions)
    .values(payload)
    .onConflictDoUpdate({
      target: gamificationMissions.code,
      set: {
        gradeCode: payload.gradeCode,
        worldKey: payload.worldKey,
        subjectCode: payload.subjectCode,
        title: payload.title,
        description: payload.description,
        missionType: payload.missionType,
        targetCount: payload.targetCount,
        rewardStars: payload.rewardStars,
        lessonSlug: payload.lessonSlug,
        active: payload.active,
      },
    });

  await db.insert(auditLogs).values({
    actorUserId,
    action: 'GAMIFICATION_MISSION_UPSERT',
    targetType: 'gamification_mission',
    targetId: payload.code,
    details: `Mission "${payload.title}" (${payload.gradeCode})`,
  });
}

export async function upsertChallengeAdmin(
  actorUserId: number,
  payload: {
    code: string;
    title: string;
    description: string;
    worldKey: string;
    targetStars: number;
    active: boolean;
  },
) {
  await db
    .insert(collectiveChallenges)
    .values({
      code: payload.code,
      title: payload.title,
      description: payload.description,
      worldKey: payload.worldKey,
      targetStars: payload.targetStars,
      currentStars: 0,
      contributorsCount: 1,
      active: payload.active,
    })
    .onConflictDoUpdate({
      target: collectiveChallenges.code,
      set: {
        title: payload.title,
        description: payload.description,
        worldKey: payload.worldKey,
        targetStars: payload.targetStars,
        active: payload.active,
      },
    });

  await db.insert(auditLogs).values({
    actorUserId,
    action: 'GAMIFICATION_CHALLENGE_UPSERT',
    targetType: 'collective_challenge',
    targetId: payload.code,
    details: `Défi collectif "${payload.title}"`,
  });
}
