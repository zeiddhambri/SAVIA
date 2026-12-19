import { randomBytes } from 'node:crypto';
import { and, asc, desc, eq, inArray, isNull, or } from 'drizzle-orm';
import { db } from './index.ts';
import {
  assessments,
  auditLogs,
  childCompetencyRecords,
  classEnrollments,
  classes,
  homeworkSubmissions,
  learningProgress,
  parentalConsents,
  parentChildren,
  parentTeacherMessages,
  pedagogicalLessons,
  personalizedLearningPaths,
  sensitiveAccessLogs,
  studentProfiles,
  studyActivityLogs,
  teacherAssignments,
  teacherProfiles,
  users,
} from './schema.ts';
import { COMPLETE_CHAPTERS, SUBJECTS } from '../data/curriculumCatalog.ts';
import { isAiTutorAccessAllowed } from '../lib/profileMutationPolicy.ts';
import { CP_PEDAGOGICAL_LESSONS_SEED } from '../data/cpPedagogicalCatalog.ts';
import type {
  ChildCompetencyItem,
  ClassEnrollmentView,
  CompetencyMasteryState,
  ConsentScope,
  IntelligentRecommendationItem,
  ParentChildDetailedReport,
  ParentConsentRecord,
  ParentProDashboardPayload,
  ParentReportBucket,
  ParentSubjectBreakdown,
  ParentTeacherThreadView,
  PersonalizedLearningPathView,
  ReportPeriod,
  SensitiveAccessLogView,
  StudyActivityEntry,
  TeacherAssignmentDetailedView,
  TeacherClassAnalyticsPayload,
} from '../types/savia.ts';

const SUBJECT_LABEL_MAP: Record<string, string> = Object.fromEntries(
  SUBJECTS.map((s) => [s.code.toLowerCase(), s.name]),
);
SUBJECT_LABEL_MAP['qlm'] = 'Questionner le monde';
SUBJECT_LABEL_MAP['francais'] = 'Français';
SUBJECT_LABEL_MAP['maths'] = 'Mathématiques';
SUBJECT_LABEL_MAP['emc'] = 'Enseignement moral et civique';
SUBJECT_LABEL_MAP['histoire-geo'] = 'Histoire-Géographie';
SUBJECT_LABEL_MAP['sciences'] = 'Sciences & Technologie';
SUBJECT_LABEL_MAP['anglais'] = 'Anglais';
SUBJECT_LABEL_MAP['arabe'] = 'Arabe';

export function getSubjectLabel(subjectCode: string): string {
  const key = subjectCode.toLowerCase();
  return SUBJECT_LABEL_MAP[key] || subjectCode.charAt(0).toUpperCase() + subjectCode.slice(1);
}

/**
 * Règle pédagogique stricte :
 * Une compétence sans tentative ni évaluation (masteryScore === null ou attemptsCount === 0)
 * est TOUJOURS classée 'not_evaluated' et JAMAIS présentée comme non maîtrisée / à renforcer.
 */
export function classifyCompetencyState(params: {
  status?: string | null;
  masteryScore: number | null;
  attemptsCount: number;
  needsRemediation?: boolean;
}): CompetencyMasteryState {
  if (params.attemptsCount <= 0 || params.masteryScore === null) {
    return 'not_evaluated';
  }
  if (params.status === 'mastered' || params.status === 'acquired' || params.masteryScore >= 80) {
    return 'acquired';
  }
  if (params.status === 'to_reinforce' || params.needsRemediation || params.masteryScore < 60) {
    return 'to_reinforce';
  }
  return 'in_progress';
}

export const CONSENT_DEFINITIONS: Array<{
  scope: ConsentScope;
  label: string;
  description: string;
  defaultGranted: boolean;
}> = [
  {
    scope: 'pedagogical_tracking',
    label: 'Suivi pédagogique familial',
    description:
      'Autorise l’enregistrement des compétences, exercices et évaluations de l’enfant pour générer ses rapports parents.',
    defaultGranted: false,
  },
  {
    scope: 'ai_tutor',
    label: 'Accompagnement SAVIA IA supervisé',
    description:
      'Autorise l’élève à utiliser le tuteur IA avec filtrage mineurs et remontée uniquement agrégée (jamais les messages bruts).',
    defaultGranted: false,
  },
  {
    scope: 'teacher_sharing',
    label: 'Partage avec l’enseignant de classe',
    description:
      'Permet à l’enseignant de la classe associée de consulter les résultats de devoirs et compétences de l’élève.',
    defaultGranted: false,
  },
  {
    scope: 'data_processing',
    label: 'Protection des données mineurs (Tunisie & RGPD)',
    description:
      'Consentement parental vérifiable requis pour la conservation sécurisée des données scolaires (révocable à tout moment).',
    defaultGranted: false,
  },
];

export async function getStudentTutorAccessState(studentUserId: number): Promise<{
  familyLinked: boolean;
  tutorAllowed: boolean;
  aiTutorConsent: boolean;
  dataProcessingConsent: boolean;
}> {
  const [profile] = await db.select({
    parentUserId: studentProfiles.parentUserId,
  }).from(studentProfiles)
    .where(eq(studentProfiles.userId, studentUserId))
    .limit(1);

  if (!profile?.parentUserId) {
    return {
      familyLinked: false,
      tutorAllowed: false,
      aiTutorConsent: false,
      dataProcessingConsent: false,
    };
  }

  const [child] = await db.select({
    id: parentChildren.id,
    tutorAllowed: parentChildren.tutorAllowed,
  }).from(parentChildren)
    .where(and(
      eq(parentChildren.parentUserId, profile.parentUserId),
      eq(parentChildren.linkedStudentUserId, studentUserId),
    ))
    .limit(1);

  if (!child) {
    return {
      familyLinked: false,
      tutorAllowed: false,
      aiTutorConsent: false,
      dataProcessingConsent: false,
    };
  }

  const consentRows = await db.select({
    scope: parentalConsents.consentScope,
    granted: parentalConsents.granted,
  }).from(parentalConsents)
    .where(and(
      eq(parentalConsents.parentUserId, profile.parentUserId),
      eq(parentalConsents.childId, child.id),
      inArray(parentalConsents.consentScope, ['ai_tutor', 'data_processing']),
    ));

  return {
    familyLinked: true,
    tutorAllowed: child.tutorAllowed === true,
    aiTutorConsent: consentRows.some((row) => row.scope === 'ai_tutor' && row.granted === true && row.consentSource === 'parent_action'),
    dataProcessingConsent: consentRows.some((row) => row.scope === 'data_processing' && row.granted === true && row.consentSource === 'parent_action'),
  };
}

export async function recordSensitiveAccessLog(params: {
  actorUserId: number;
  actorRole: string;
  actionType: string;
  resourceType: string;
  resourceId: string;
  targetLabel: string;
  details: string;
}) {
  try {
    await db.insert(sensitiveAccessLogs).values({
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      actionType: params.actionType,
      resourceType: params.resourceType,
      resourceId: params.resourceId.slice(0, 80),
      targetLabel: params.targetLabel.slice(0, 100),
      details: params.details.slice(0, 240),
    });
  } catch (err) {
    console.error('Sensitive access log error:', err);
  }
}

export async function recordStudyActivity(params: {
  studentUserId?: number | null;
  parentChildId?: number | null;
  gradeCode: string;
  subjectCode: string;
  activityType: 'lesson' | 'exercise' | 'evaluation' | 'tutor' | 'homework';
  title: string;
  competencyCode?: string;
  competencyTitle?: string;
  durationMinutes?: number;
  scorePercent?: number | null;
}) {
  try {
    const today = new Date().toISOString().slice(0, 10);
    await db.insert(studyActivityLogs).values({
      studentUserId: params.studentUserId ?? null,
      parentChildId: params.parentChildId ?? null,
      gradeCode: params.gradeCode || 'CP',
      subjectCode: params.subjectCode || 'francais',
      activityType: params.activityType,
      title: params.title.slice(0, 140),
      competencyCode: (params.competencyCode || '').slice(0, 60),
      competencyTitle: (params.competencyTitle || '').slice(0, 140),
      durationMinutes: Math.max(1, Math.min(180, params.durationMinutes ?? 8)),
      scorePercent:
        typeof params.scorePercent === 'number'
          ? Math.max(0, Math.min(100, Math.round(params.scorePercent)))
          : null,
      activityDate: today,
    });
  } catch (err) {
    console.error('Study activity log write error:', err);
  }
}

async function getBaselineCompetenciesForGrade(gradeCode: string) {
  const dbLessons = await db
    .select({
      slug: pedagogicalLessons.slug,
      gradeCode: pedagogicalLessons.gradeCode,
      subjectCode: pedagogicalLessons.subjectCode,
      subjectLabel: pedagogicalLessons.subjectLabel,
      lessonTitle: pedagogicalLessons.lessonTitle,
      competenciesJson: pedagogicalLessons.competenciesJson,
    })
    .from(pedagogicalLessons)
    .where(eq(pedagogicalLessons.gradeCode, gradeCode));

  const seen = new Map<
    string,
    {
      competencyCode: string;
      competencyTitle: string;
      subjectCode: string;
      subjectLabel: string;
      lessonSlug: string;
      lessonTitle: string;
    }
  >();

  for (const les of dbLessons) {
    for (const c of les.competenciesJson || []) {
      if (!seen.has(c.code)) {
        seen.set(c.code, {
          competencyCode: c.code,
          competencyTitle: c.title,
          subjectCode: les.subjectCode,
          subjectLabel: les.subjectLabel || getSubjectLabel(les.subjectCode),
          lessonSlug: les.slug,
          lessonTitle: les.lessonTitle,
        });
      }
    }
  }

  // Fallback / enrichment from seed catalog & COMPLETE_CHAPTERS for upper grades
  if (seen.size < 4) {
    for (const ch of COMPLETE_CHAPTERS.filter((c) => c.gradeCode === gradeCode)) {
      for (const comp of ch.competencies) {
        if (!seen.has(comp.code)) {
          seen.set(comp.code, {
            competencyCode: comp.code,
            competencyTitle: comp.title,
            subjectCode: ch.subjectCode,
            subjectLabel: getSubjectLabel(ch.subjectCode),
            lessonSlug: ch.slug,
            lessonTitle: ch.title,
          });
        }
      }
    }
  }

  if (seen.size === 0) {
    for (const les of CP_PEDAGOGICAL_LESSONS_SEED.slice(0, 6)) {
      for (const c of les.competenciesJson) {
        if (!seen.has(c.code)) {
          seen.set(c.code, {
            competencyCode: c.code,
            competencyTitle: c.title,
            subjectCode: les.subjectCode,
            subjectLabel: les.subjectLabel,
            lessonSlug: les.slug,
            lessonTitle: les.lessonTitle,
          });
        }
      }
    }
  }

  return Array.from(seen.values());
}

function buildTimeSeriesBuckets(
  period: ReportPeriod,
  activities: Array<{
    activityDate: string;
    durationMinutes: number;
    scorePercent: number | null;
  }>,
): ParentReportBucket[] {
  const now = new Date();
  const buckets: ParentReportBucket[] = [];

  if (period === 'daily') {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const iso = d.toISOString().slice(0, 10);
      const matching = activities.filter((a) => a.activityDate === iso);
      const scores = matching.map((m) => m.scorePercent).filter((s): s is number => s !== null);
      buckets.push({
        label: d.toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit' }),
        minutes: matching.reduce((acc, m) => acc + m.durationMinutes, 0),
        activitiesCount: matching.length,
        avgScorePercent:
          scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
      });
    }
  } else if (period === 'weekly') {
    for (let w = 5; w >= 0; w--) {
      const end = new Date(now.getTime() - w * 7 * 86400000);
      const start = new Date(end.getTime() - 6 * 86400000);
      const startIso = start.toISOString().slice(0, 10);
      const endIso = end.toISOString().slice(0, 10);
      const matching = activities.filter(
        (a) => a.activityDate >= startIso && a.activityDate <= endIso,
      );
      const scores = matching.map((m) => m.scorePercent).filter((s): s is number => s !== null);
      buckets.push({
        label: w === 0 ? 'Cette sem.' : `S-${w}`,
        minutes: matching.reduce((acc, m) => acc + m.durationMinutes, 0),
        activitiesCount: matching.length,
        avgScorePercent:
          scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
      });
    }
  } else {
    for (let m = 5; m >= 0; m--) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const matching = activities.filter((a) => a.activityDate.startsWith(ym));
      const scores = matching.map((x) => x.scorePercent).filter((s): s is number => s !== null);
      buckets.push({
        label: d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
        minutes: matching.reduce((acc, x) => acc + x.durationMinutes, 0),
        activitiesCount: matching.length,
        avgScorePercent:
          scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
      });
    }
  }

  return buckets;
}

function buildIntelligentRecommendations(params: {
  childName: string;
  gradeCode: string;
  competencies: ChildCompetencyItem[];
  subjectBreakdown: ParentSubjectBreakdown[];
  weeklyDoneMinutes: number;
  weeklyGoalMinutes: number;
  availableLessons: Array<{
    slug: string;
    subjectCode: string;
    subjectLabel: string;
    lessonTitle: string;
    durationMinutes: number;
  }>;
}): IntelligentRecommendationItem[] {
  const recs: IntelligentRecommendationItem[] = [];
  const strongSubject = params.subjectBreakdown
    .filter((s) => s.acquiredCount > 0 || (s.averageScorePercent ?? 0) >= 75)
    .sort((a, b) => (b.averageScorePercent ?? 0) - (a.averageScorePercent ?? 0))[0];

  const toReinforce = params.competencies.filter((c) => c.state === 'to_reinforce');
  const inProgress = params.competencies.filter((c) => c.state === 'in_progress');
  const notEvaluated = params.competencies.filter((c) => c.state === 'not_evaluated');

  if (toReinforce.length > 0) {
    const primaryWeak = toReinforce[0];
    const matchingLessons = params.availableLessons
      .filter((l) => l.subjectCode === primaryWeak.subjectCode)
      .slice(0, 3);

    const strengthClause = strongSubject
      ? `${params.childName} progresse bien en ${strongSubject.subjectLabel}, mais gagnerait à travailler davantage « ${primaryWeak.competencyTitle} ».`
      : `${params.childName} gagnerait à consolider la compétence « ${primaryWeak.competencyTitle} » en ${primaryWeak.subjectLabel}.`;

    recs.push({
      id: `rec-reinforce-${primaryWeak.competencyCode}`,
      priority: 'renforcement',
      subjectCode: primaryWeak.subjectCode,
      subjectLabel: primaryWeak.subjectLabel,
      headline: `${strengthClause} Nous recommandons ${Math.max(2, matchingLessons.length)} activités ciblées cette semaine.`,
      rationale: `Maîtrise actuelle : ${primaryWeak.masteryScore ?? 0}% sur ${primaryWeak.attemptsCount} essai(s). Des exercices courts sans pression permettent de débloquer cette notion.`,
      suggestedActivities:
        matchingLessons.length > 0
          ? matchingLessons.map((l) => ({
              title: l.lessonTitle,
              durationMinutes: l.durationMinutes,
              lessonSlug: l.slug,
            }))
          : [
              {
                title: `Atelier guidé : ${primaryWeak.competencyTitle}`,
                durationMinutes: 15,
              },
              {
                title: `Exercices progressifs en ${primaryWeak.subjectLabel}`,
                durationMinutes: 10,
              },
            ],
    });
  }

  if (inProgress.length > 0) {
    const target = inProgress[0];
    const lessons = params.availableLessons
      .filter((l) => l.subjectCode === target.subjectCode)
      .slice(0, 2);
    recs.push({
      id: `rec-consolidate-${target.competencyCode}`,
      priority: 'consolidation',
      subjectCode: target.subjectCode,
      subjectLabel: target.subjectLabel,
      headline: `Consolidation proche de la maîtrise : « ${target.competencyTitle} » (${target.masteryScore ?? 65}%).`,
      rationale:
        'Encore une ou deux courtes séances d’entraînement permettront de valider définitivement cette compétence.',
      suggestedActivities:
        lessons.length > 0
          ? lessons.map((l) => ({
              title: l.lessonTitle,
              durationMinutes: l.durationMinutes,
              lessonSlug: l.slug,
            }))
          : [{ title: `Révision active : ${target.competencyTitle}`, durationMinutes: 12 }],
    });
  }

  if (notEvaluated.length > 0) {
    const nextComp = notEvaluated[0];
    const lessons = params.availableLessons
      .filter((l) => l.subjectCode === nextComp.subjectCode)
      .slice(0, 2);
    recs.push({
      id: `rec-discover-${nextComp.competencyCode}`,
      priority: 'ouverture',
      subjectCode: nextComp.subjectCode,
      subjectLabel: nextComp.subjectLabel,
      headline: `Prochaine découverte en ${nextComp.subjectLabel} : « ${nextComp.competencyTitle} » (non encore évaluée).`,
      rationale: `Cette compétence du niveau ${params.gradeCode} n’a pas encore été abordée. Elle peut être introduite en douceur par une première activité de découverte.`,
      suggestedActivities:
        lessons.length > 0
          ? lessons.map((l) => ({
              title: l.lessonTitle,
              durationMinutes: l.durationMinutes,
              lessonSlug: l.slug,
            }))
          : [{ title: `Découverte : ${nextComp.competencyTitle}`, durationMinutes: 15 }],
    });
  }

  if (params.weeklyDoneMinutes < params.weeklyGoalMinutes * 0.5) {
    recs.push({
      id: 'rec-regularity',
      priority: 'consolidation',
      subjectCode: 'francais',
      subjectLabel: 'Régularité hebdomadaire',
      headline: `Objectif de rythme : ${params.weeklyDoneMinutes} min réalisées sur ${params.weeklyGoalMinutes} min prévues cette semaine.`,
      rationale:
        'Trois courtes sessions de 15 minutes réparties sur la semaine offrent une meilleure mémorisation qu’une longue séance isolée.',
      suggestedActivities: [
        { title: 'Séance courte de lecture ou calcul mental (15 min)', durationMinutes: 15 },
      ],
    });
  }

  return recs.slice(0, 4);
}

async function ensureChildConsentsInitialized(parentUserId: number, childId: number) {
  for (const def of CONSENT_DEFINITIONS) {
    await db
      .insert(parentalConsents)
      .values({
        parentUserId,
        childId,
        consentScope: def.scope,
        granted: def.defaultGranted,
        consentSource: 'system_default',
        consentVersion: 'SAVIA-RGPD-TN-2026.1',
        grantedAt: def.defaultGranted ? new Date() : null,
      })
      .onConflictDoNothing({
        target: [
          parentalConsents.parentUserId,
          parentalConsents.childId,
          parentalConsents.consentScope,
        ],
      });
  }
}

/**
 * Server-side authorization gate for the learner AI tutor.
 * A learner must be linked to a family child record and have both required
 * granular consents explicitly granted; UI flags alone are never sufficient.
 */
export async function canStudentUseAiTutor(studentUserId: number): Promise<boolean> {
  const [child] = await db
    .select({ id: parentChildren.id, parentUserId: parentChildren.parentUserId, tutorAllowed: parentChildren.tutorAllowed })
    .from(parentChildren)
    .where(eq(parentChildren.linkedStudentUserId, studentUserId))
    .limit(1);

  if (!child) return false;

  const consentRows = await db
    .select({ scope: parentalConsents.consentScope, granted: parentalConsents.granted, consentSource: parentalConsents.consentSource })
    .from(parentalConsents)
    .where(and(
      eq(parentalConsents.parentUserId, child.parentUserId),
      eq(parentalConsents.childId, child.id),
      inArray(parentalConsents.consentScope, ['ai_tutor', 'data_processing']),
    ));

  return isAiTutorAccessAllowed({
    role: 'student',
    familyLinked: true,
    tutorAllowed: child.tutorAllowed,
    aiTutorConsent: consentRows.some((row) => row.scope === 'ai_tutor' && row.granted === true),
    dataProcessingConsent: consentRows.some((row) => row.scope === 'data_processing' && row.granted === true),
  });
}

export async function createParentChildPro(
  parentUserId: number,
  actorRole: string,
  payload: {
    childName: string;
    gradeCode: string;
    schoolName?: string;
    guardianRelation?: string;
    weeklyGoalMinutes?: number;
    studentLinkCode?: string;
  },
) {
  const familyLinkCode = `FAM-${randomBytes(8).toString('hex').toUpperCase()}`;
  const [inserted] = await db
    .insert(parentChildren)
    .values({
      parentUserId,
      childName: payload.childName.trim().slice(0, 60),
      gradeCode: payload.gradeCode || 'CP',
      schoolName: (payload.schoolName || 'Établissement français en Tunisie').slice(0, 100),
      guardianRelation: (payload.guardianRelation || 'Parent / Tuteur légal').slice(0, 50),
      weeklyGoalMinutes: Math.max(30, Math.min(900, payload.weeklyGoalMinutes ?? 150)),
      weeklyMinutes: 0,
      averageScore: 0,
      tutorAllowed: false,
      familyLinkCode,
    })
    .returning();

  await ensureChildConsentsInitialized(parentUserId, inserted.id);

  // If teacher invitation code was provided during registration, attempt enrollment safely
  if (payload.studentLinkCode && payload.studentLinkCode.trim().startsWith('SAVIA-')) {
    const [targetClass] = await db
      .select()
      .from(classes)
      .where(eq(classes.inviteCode, payload.studentLinkCode.trim().toUpperCase()))
      .limit(1);
    if (targetClass) {
      const [shareConsent] = await db
        .select({ granted: parentalConsents.granted, consentSource: parentalConsents.consentSource })
        .from(parentalConsents)
        .where(and(
          eq(parentalConsents.parentUserId, parentUserId),
          eq(parentalConsents.childId, inserted.id),
          eq(parentalConsents.consentScope, 'teacher_sharing'),
        ))
        .limit(1);
      await db
        .insert(classEnrollments)
        .values({
          classId: targetClass.id,
          parentUserId,
          parentChildId: inserted.id,
          studentName: inserted.childName,
          gradeCode: inserted.gradeCode,
          enrollmentStatus: 'active',
          guardianShareApproved: shareConsent?.granted === true && shareConsent?.consentSource === 'parent_action',
        })
        .onConflictDoNothing();
    }
  }

  await recordSensitiveAccessLog({
    actorUserId: parentUserId,
    actorRole,
    actionType: 'CHILD_LINKED',
    resourceType: 'parent_children',
    resourceId: String(inserted.id),
    targetLabel: inserted.childName,
    details: `Création du dossier familial protégé (${inserted.gradeCode}) avec consentement parental initialisé.`,
  });

  return inserted;
}

export async function linkStudentAccountToChildByFamilyCode(
  studentUserId: number,
  familyLinkCode: string,
) {
  const code = familyLinkCode.trim().toUpperCase();

  return db.transaction(async (tx) => {
    const [child] = await tx
      .select()
      .from(parentChildren)
      .where(eq(parentChildren.familyLinkCode, code))
      .limit(1);

    if (!child) {
      throw new Error('Code famille introuvable. Vérifiez le code fourni par votre parent.');
    }

    // A family code may only bind one student account. Never silently replace
    // an existing link, including when two requests race concurrently.
    if (child.linkedStudentUserId && child.linkedStudentUserId !== studentUserId) {
      throw new Error('Ce dossier familial est déjà rattaché à un autre compte élève.');
    }

    const [studentProfile] = await tx
      .select({ parentUserId: studentProfiles.parentUserId })
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, studentUserId))
      .limit(1);
    if (studentProfile?.parentUserId && studentProfile.parentUserId !== child.parentUserId) {
      throw new Error('Ce compte élève est déjà rattaché à une autre famille.');
    }

    if (!child.linkedStudentUserId) {
      const [claimed] = await tx
        .update(parentChildren)
        .set({ linkedStudentUserId: studentUserId })
        .where(and(
          eq(parentChildren.id, child.id),
          isNull(parentChildren.linkedStudentUserId),
        ))
        .returning({ id: parentChildren.id });

      if (!claimed) {
        const [latest] = await tx
          .select({ linkedStudentUserId: parentChildren.linkedStudentUserId })
          .from(parentChildren)
          .where(eq(parentChildren.id, child.id))
          .limit(1);
        if (latest?.linkedStudentUserId !== studentUserId) {
          throw new Error('Ce dossier familial vient d’être rattaché à un autre compte élève.');
        }
      }
    }

    await tx
      .update(studentProfiles)
      .set({ parentUserId: child.parentUserId })
      .where(eq(studentProfiles.userId, studentUserId));

    // Propagate the verified link to existing class enrollments atomically.
    await tx
      .update(classEnrollments)
      .set({ studentUserId })
      .where(eq(classEnrollments.parentChildId, child.id));

    await tx.insert(sensitiveAccessLogs).values({
      actorUserId: studentUserId,
      actorRole: 'student',
      actionType: 'CHILD_LINKED',
      resourceType: 'parent_children',
      resourceId: String(child.id),
      targetLabel: child.childName,
      details: 'Rattachement du compte élève au dossier parental via code famille.',
    });

    return child;
  });
}

export async function enrollChildInClassByInviteCode(
  parentUserId: number,
  actorRole: string,
  childId: number,
  inviteCode: string,
) {
  const [child] = await db
    .select()
    .from(parentChildren)
    .where(and(eq(parentChildren.id, childId), eq(parentChildren.parentUserId, parentUserId)))
    .limit(1);
  if (!child) {
    throw new Error('Dossier enfant introuvable ou non autorisé.');
  }

  const [cls] = await db
    .select()
    .from(classes)
    .where(eq(classes.inviteCode, inviteCode.trim().toUpperCase()))
    .limit(1);
  if (!cls) {
    throw new Error('Code classe introuvable. Vérifiez le code transmis par l’enseignant.');
  }

  const [consent] = await db
    .select()
    .from(parentalConsents)
    .where(
      and(
        eq(parentalConsents.parentUserId, parentUserId),
        eq(parentalConsents.childId, child.id),
        eq(parentalConsents.consentScope, 'teacher_sharing'),
      ),
    )
    .limit(1);

  const shareApproved = consent?.granted === true && consent?.consentSource === 'parent_action';

  await db
    .insert(classEnrollments)
    .values({
      classId: cls.id,
      studentUserId: child.linkedStudentUserId,
      parentUserId,
      parentChildId: child.id,
      studentName: child.childName,
      gradeCode: child.gradeCode,
      enrollmentStatus: 'active',
      guardianShareApproved: shareApproved,
    })
    .onConflictDoUpdate({
      target: [classEnrollments.classId, classEnrollments.studentName],
      set: {
        parentUserId,
        parentChildId: child.id,
        studentUserId: child.linkedStudentUserId,
        guardianShareApproved: shareApproved,
      },
    });

  await recordSensitiveAccessLog({
    actorUserId: parentUserId,
    actorRole,
    actionType: 'CHILD_LINKED',
    resourceType: 'classes',
    resourceId: String(cls.id),
    targetLabel: `${child.childName} → ${cls.name}`,
    details: `Inscription de l’enfant dans la classe ${cls.name} (${cls.gradeCode}).`,
  });

  return cls;
}

export async function updateParentConsentGranular(
  parentUserId: number,
  actorRole: string,
  payload: {
    childId: number;
    scope: ConsentScope;
    granted: boolean;
  },
) {
  const [child] = await db
    .select()
    .from(parentChildren)
    .where(and(eq(parentChildren.id, payload.childId), eq(parentChildren.parentUserId, parentUserId)))
    .limit(1);

  if (!child) {
    throw new Error('Enfant introuvable dans votre espace familial.');
  }

  const now = new Date();
  await db
    .insert(parentalConsents)
    .values({
      parentUserId,
      childId: child.id,
      consentScope: payload.scope,
      granted: payload.granted,
      consentSource: 'parent_action',
      consentVersion: 'SAVIA-RGPD-TN-2026.1',
      grantedAt: payload.granted ? now : null,
      revokedAt: payload.granted ? null : now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [
        parentalConsents.parentUserId,
        parentalConsents.childId,
        parentalConsents.consentScope,
      ],
      set: {
        granted: payload.granted,
        consentSource: 'parent_action',
        grantedAt: payload.granted ? now : null,
        revokedAt: payload.granted ? null : now,
        updatedAt: now,
      },
    });

  if (payload.scope === 'ai_tutor') {
    await db
      .update(parentChildren)
      .set({ tutorAllowed: payload.granted })
      .where(eq(parentChildren.id, child.id));
  }

  if (payload.scope === 'teacher_sharing') {
    await db
      .update(classEnrollments)
      .set({ guardianShareApproved: payload.granted })
      .where(eq(classEnrollments.parentChildId, child.id));
  }

  await db.insert(auditLogs).values({
    actorUserId: parentUserId,
    action: 'PARENTAL_CONSENT_UPDATED',
    targetType: 'parental_consents',
    targetId: `${child.id}:${payload.scope}`,
    details: `Consentement "${payload.scope}" ${payload.granted ? 'accordé' : 'révoqué'} pour ${child.childName}.`,
  });

  await recordSensitiveAccessLog({
    actorUserId: parentUserId,
    actorRole,
    actionType: 'CONSENT_CHANGE',
    resourceType: 'parental_consents',
    resourceId: String(child.id),
    targetLabel: child.childName,
    details: `Consentement « ${payload.scope} » ${payload.granted ? 'activé' : 'révoqué'} (RGPD / Protection des mineurs).`,
  });
}

export async function getParentProDashboard(params: {
  parentUserId: number;
  actorRole: string;
  selectedChildId?: number;
  period?: ReportPeriod;
  logView?: boolean;
}): Promise<ParentProDashboardPayload> {
  const period: ReportPeriod =
    params.period === 'daily' || params.period === 'monthly' ? params.period : 'weekly';

  const childrenRows = await db
    .select()
    .from(parentChildren)
    .where(eq(parentChildren.parentUserId, params.parentUserId))
    .orderBy(asc(parentChildren.createdAt));

  // Backfill legacy family codes with cryptographically secure randomness.
  // The conditional update prevents concurrent dashboard loads from replacing
  // a code that another request has already assigned.
  for (const ch of childrenRows) {
    if (!ch.familyLinkCode) {
      const code = `FAM-${ch.id}-${randomBytes(4).toString('hex').toUpperCase()}`;
      const [updated] = await db
        .update(parentChildren)
        .set({ familyLinkCode: code })
        .where(and(eq(parentChildren.id, ch.id), isNull(parentChildren.familyLinkCode)))
        .returning({ familyLinkCode: parentChildren.familyLinkCode });
      if (updated?.familyLinkCode) {
        ch.familyLinkCode = updated.familyLinkCode;
      } else {
        const [current] = await db
          .select({ familyLinkCode: parentChildren.familyLinkCode })
          .from(parentChildren)
          .where(eq(parentChildren.id, ch.id))
          .limit(1);
        ch.familyLinkCode = current?.familyLinkCode ?? null;
      }
    }
  }

  let selectedChildReport: ParentChildDetailedReport | null = null;
  const activeChild =
    childrenRows.find((c) => c.id === params.selectedChildId) || childrenRows[0] || null;

  if (activeChild) {
    await ensureChildConsentsInitialized(params.parentUserId, activeChild.id);

    const [
      consentRows,
      childCompRows,
      baselineCompetencies,
      gradeLessons,
      childActivities,
      enrollmentsForChild,
    ] = await Promise.all([
      db
        .select()
        .from(parentalConsents)
        .where(
          and(
            eq(parentalConsents.parentUserId, params.parentUserId),
            eq(parentalConsents.childId, activeChild.id),
          ),
        ),
      db
        .select()
        .from(childCompetencyRecords)
        .where(eq(childCompetencyRecords.parentChildId, activeChild.id)),
      getBaselineCompetenciesForGrade(activeChild.gradeCode),
      db
        .select({
          slug: pedagogicalLessons.slug,
          subjectCode: pedagogicalLessons.subjectCode,
          subjectLabel: pedagogicalLessons.subjectLabel,
          lessonTitle: pedagogicalLessons.lessonTitle,
          durationMinutes: pedagogicalLessons.durationMinutes,
        })
        .from(pedagogicalLessons)
        .where(eq(pedagogicalLessons.gradeCode, activeChild.gradeCode)),
      db
        .select()
        .from(studyActivityLogs)
        .where(
          activeChild.linkedStudentUserId
            ? or(
                eq(studyActivityLogs.parentChildId, activeChild.id),
                eq(studyActivityLogs.studentUserId, activeChild.linkedStudentUserId),
              )
            : eq(studyActivityLogs.parentChildId, activeChild.id),
        )
        .orderBy(desc(studyActivityLogs.createdAt))
        .limit(80),
      db
        .select()
        .from(classEnrollments)
        .where(eq(classEnrollments.parentChildId, activeChild.id)),
    ]);

    // If linked to an actual student user account, pull their real learningProgress & assessments
    const studentProgressRows = activeChild.linkedStudentUserId
      ? await db
          .select()
          .from(learningProgress)
          .where(eq(learningProgress.studentUserId, activeChild.linkedStudentUserId))
      : [];

    const studentAssessmentsRows = activeChild.linkedStudentUserId
      ? await db
          .select()
          .from(assessments)
          .where(eq(assessments.studentUserId, activeChild.linkedStudentUserId))
          .orderBy(desc(assessments.completedAt))
          .limit(20)
      : [];

    // Also include parent's own student profile progress ONLY if linkedStudentUserId === parentUserId (or none linked and parent self-tests)
    // Wait: to keep strict isolation between parent's own student profile and separate children, only pull studentProgressRows when linkedStudentUserId is explicitly set!
    const mergedCompMap = new Map<string, ChildCompetencyItem>();

    // 1. Seed baseline competencies as strictly 'not_evaluated' (masteryScore: null)
    for (const base of baselineCompetencies) {
      mergedCompMap.set(base.competencyCode, {
        competencyCode: base.competencyCode,
        competencyTitle: base.competencyTitle,
        subjectCode: base.subjectCode,
        subjectLabel: base.subjectLabel,
        state: 'not_evaluated',
        masteryScore: null,
        attemptsCount: 0,
        lastEvaluatedAt: null,
      });
    }

    // 2. Overlay childCompetencyRecords
    for (const rec of childCompRows) {
      mergedCompMap.set(rec.competencyCode, {
        competencyCode: rec.competencyCode,
        competencyTitle: rec.competencyTitle,
        subjectCode: rec.subjectCode,
        subjectLabel: getSubjectLabel(rec.subjectCode),
        state: classifyCompetencyState({
          status: rec.status,
          masteryScore: rec.masteryScore,
          attemptsCount: rec.attemptsCount,
        }),
        masteryScore: rec.attemptsCount > 0 ? rec.masteryScore : null,
        attemptsCount: rec.attemptsCount,
        lastEvaluatedAt: rec.lastEvaluatedAt ? rec.lastEvaluatedAt.toISOString() : null,
      });
    }

    // 3. Overlay real student learningProgress when student account is linked
    for (const lp of studentProgressRows) {
      mergedCompMap.set(lp.competencyCode, {
        competencyCode: lp.competencyCode,
        competencyTitle: lp.competencyTitle,
        subjectCode: lp.subjectCode,
        subjectLabel: getSubjectLabel(lp.subjectCode),
        state: classifyCompetencyState({
          status: lp.status,
          masteryScore: lp.attemptsCount > 0 ? lp.masteryScore : null,
          attemptsCount: lp.attemptsCount,
          needsRemediation: lp.needsRemediation,
        }),
        masteryScore: lp.attemptsCount > 0 ? lp.masteryScore : null,
        attemptsCount: lp.attemptsCount,
        lastEvaluatedAt: lp.lastPracticedAt ? lp.lastPracticedAt.toISOString() : null,
      });
    }

    const competencies = Array.from(mergedCompMap.values());

    // Subject breakdown
    const subjectMap = new Map<string, ParentSubjectBreakdown>();
    for (const comp of competencies) {
      const code = comp.subjectCode.toLowerCase();
      if (!subjectMap.has(code)) {
        subjectMap.set(code, {
          subjectCode: code,
          subjectLabel: comp.subjectLabel,
          acquiredCount: 0,
          inProgressCount: 0,
          toReinforceCount: 0,
          notEvaluatedCount: 0,
          totalMinutes: 0,
          averageScorePercent: null,
        });
      }
      const entry = subjectMap.get(code)!;
      if (comp.state === 'acquired') entry.acquiredCount += 1;
      else if (comp.state === 'in_progress') entry.inProgressCount += 1;
      else if (comp.state === 'to_reinforce') entry.toReinforceCount += 1;
      else entry.notEvaluatedCount += 1;
    }

    for (const act of childActivities) {
      const code = act.subjectCode.toLowerCase();
      if (!subjectMap.has(code)) {
        subjectMap.set(code, {
          subjectCode: code,
          subjectLabel: getSubjectLabel(code),
          acquiredCount: 0,
          inProgressCount: 0,
          toReinforceCount: 0,
          notEvaluatedCount: 0,
          totalMinutes: 0,
          averageScorePercent: null,
        });
      }
      subjectMap.get(code)!.totalMinutes += act.durationMinutes;
    }

    for (const [code, sb] of subjectMap.entries()) {
      const evaluatedScores = competencies
        .filter((c) => c.subjectCode.toLowerCase() === code && c.masteryScore !== null)
        .map((c) => c.masteryScore as number);
      sb.averageScorePercent =
        evaluatedScores.length > 0
          ? Math.round(evaluatedScores.reduce((a, b) => a + b, 0) / evaluatedScores.length)
          : null;
    }

    const subjectBreakdown = Array.from(subjectMap.values());
    const evaluatedMasteryScores = competencies
      .filter((c) => c.state !== 'not_evaluated' && c.masteryScore !== null)
      .map((c) => c.masteryScore as number);

    const overallMasteryPercent =
      evaluatedMasteryScores.length > 0
        ? Math.round(
            evaluatedMasteryScores.reduce((a, b) => a + b, 0) / evaluatedMasteryScores.length,
          )
        : null;

    // Period filtering for studyActivityLogs
    const now = new Date();
    const daysWindow = period === 'daily' ? 1 : period === 'weekly' ? 7 : 30;
    const cutoffIso = new Date(now.getTime() - (daysWindow - 1) * 86400000)
      .toISOString()
      .slice(0, 10);
    const periodActivities = childActivities.filter((a) => a.activityDate >= cutoffIso);
    const weekCutoffIso = new Date(now.getTime() - 6 * 86400000).toISOString().slice(0, 10);
    const weeklyDoneMinutes = childActivities
      .filter((a) => a.activityDate >= weekCutoffIso)
      .reduce((acc, a) => acc + a.durationMinutes, 0);

    const timeSeries = buildTimeSeriesBuckets(period, childActivities);

    const consents: ParentConsentRecord[] = CONSENT_DEFINITIONS.map((def) => {
      const row = consentRows.find((r) => r.consentScope === def.scope);
      return {
        scope: def.scope,
        label: def.label,
        description: def.description,
        granted: row ? row.granted && row.consentSource === 'parent_action' : def.defaultGranted,
        consentVersion: row?.consentVersion || 'SAVIA-RGPD-TN-2026.1',
        updatedAt: row?.updatedAt ? row.updatedAt.toISOString() : new Date().toISOString(),
      };
    });

    // Linked class teachers for messaging
    const classIds = enrollmentsForChild.map((e) => e.classId);
    const linkedTeachers: ParentChildDetailedReport['linkedTeachers'] = [];
    if (classIds.length > 0) {
      const classRows = await db
        .select()
        .from(classes)
        .where(inArray(classes.id, classIds));
      const teacherIds = Array.from(new Set(classRows.map((c) => c.teacherUserId)));
      const teacherUsers =
        teacherIds.length > 0
          ? await db.select().from(users).where(inArray(users.id, teacherIds))
          : [];
      const teacherSpecs =
        teacherIds.length > 0
          ? await db
              .select()
              .from(teacherProfiles)
              .where(inArray(teacherProfiles.userId, teacherIds))
          : [];

      for (const cls of classRows) {
        const tUser = teacherUsers.find((u) => u.id === cls.teacherUserId);
        const tProf = teacherSpecs.find((p) => p.userId === cls.teacherUserId);
        linkedTeachers.push({
          classId: cls.id,
          className: cls.name,
          gradeCode: cls.gradeCode,
          teacherUserId: cls.teacherUserId,
          teacherName: tUser?.displayName || 'Enseignant SAVIA',
          subjectSpecialty: tProf?.subjectSpecialty || 'Enseignement général',
        });
      }
    }

    const recommendations = buildIntelligentRecommendations({
      childName: activeChild.childName,
      gradeCode: activeChild.gradeCode,
      competencies,
      subjectBreakdown,
      weeklyDoneMinutes: Math.max(weeklyDoneMinutes, activeChild.weeklyMinutes),
      weeklyGoalMinutes: activeChild.weeklyGoalMinutes || 150,
      availableLessons: gradeLessons,
    });

    selectedChildReport = {
      child: {
        id: activeChild.id,
        childName: activeChild.childName,
        gradeCode: activeChild.gradeCode,
        schoolName: activeChild.schoolName || 'Établissement français en Tunisie',
        guardianRelation: activeChild.guardianRelation || 'Parent / Tuteur légal',
        familyLinkCode: activeChild.familyLinkCode,
        linkedStudentUserId: activeChild.linkedStudentUserId ?? null,
        weeklyGoalMinutes: activeChild.weeklyGoalMinutes || 150,
        weeklyDoneMinutes: Math.max(weeklyDoneMinutes, activeChild.weeklyMinutes),
        tutorAllowed: activeChild.tutorAllowed,
      },
      period,
      kpis: {
        overallMasteryPercent,
        totalMinutesInPeriod: periodActivities.reduce((acc, a) => acc + a.durationMinutes, 0),
        activitiesInPeriod: periodActivities.length,
        acquiredCount: competencies.filter((c) => c.state === 'acquired').length,
        inProgressCount: competencies.filter((c) => c.state === 'in_progress').length,
        toReinforceCount: competencies.filter((c) => c.state === 'to_reinforce').length,
        notEvaluatedCount: competencies.filter((c) => c.state === 'not_evaluated').length,
        evaluationsCount: studentAssessmentsRows.length,
      },
      competencies,
      subjectBreakdown,
      timeSeries,
      evaluations: studentAssessmentsRows.map((a) => ({
        id: a.id,
        title: a.title,
        subjectLabel: a.chapterSlug.includes('math')
          ? 'Mathématiques'
          : a.chapterSlug.includes('qlm')
            ? 'Questionner le monde'
            : 'Français',
        scorePercent: a.scorePercent,
        totalQuestions: a.totalQuestions,
        correctCount: a.correctCount,
        durationSeconds: a.durationSeconds,
        completedAt: a.completedAt.toISOString(),
      })),
      recentActivities: childActivities.slice(0, 20).map((a) => ({
        id: a.id,
        activityDate: a.activityDate,
        activityType: a.activityType as StudyActivityEntry['activityType'],
        subjectCode: a.subjectCode,
        subjectLabel: getSubjectLabel(a.subjectCode),
        title: a.title,
        competencyTitle: a.competencyTitle || '',
        durationMinutes: a.durationMinutes,
        scorePercent: a.scorePercent ?? null,
      })),
      recommendations,
      consents,
      linkedTeachers,
    };

    if (params.logView) {
      await recordSensitiveAccessLog({
        actorUserId: params.parentUserId,
        actorRole: params.actorRole,
        actionType: 'VIEW_CHILD_REPORT',
        resourceType: 'parent_children',
        resourceId: String(activeChild.id),
        targetLabel: activeChild.childName,
        details: `Consultation du rapport pédagogique (${period}) de ${activeChild.childName}.`,
      });
    }
  }

  const logsRows = await db
    .select()
    .from(sensitiveAccessLogs)
    .where(eq(sensitiveAccessLogs.actorUserId, params.parentUserId))
    .orderBy(desc(sensitiveAccessLogs.createdAt))
    .limit(20);

  return {
    children: childrenRows.map((c) => ({
      id: c.id,
      childName: c.childName,
      gradeCode: c.gradeCode,
      schoolName: c.schoolName || 'Établissement français en Tunisie',
      familyLinkCode: c.familyLinkCode,
      linkedStudentUserId: c.linkedStudentUserId ?? null,
      weeklyMinutes: c.weeklyMinutes,
      weeklyGoalMinutes: c.weeklyGoalMinutes || 150,
      averageScore: c.averageScore,
      tutorAllowed: c.tutorAllowed,
    })),
    selectedChildReport,
    sensitiveAccessLogs: logsRows.map((l) => ({
      id: l.id,
      actorRole: l.actorRole,
      actionType: l.actionType,
      resourceType: l.resourceType,
      targetLabel: l.targetLabel,
      details: l.details,
      createdAt: l.createdAt.toISOString(),
    })),
    privacyStatement:
      'Protection des données des mineurs : isolement strict par famille, consentements révocables, aucune exposition des échanges privés avec l’assistant IA, et journalisation des accès sensibles.',
  };
}

// ==================== ESPACE ENSEIGNANTS ====================

export async function enrollStudentInTeacherClass(
  teacherUserId: number,
  actorRole: string,
  payload: {
    classId: number;
    studentName: string;
    familyLinkCode?: string;
  },
) {
  const [cls] = await db
    .select()
    .from(classes)
    .where(and(eq(classes.id, payload.classId), eq(classes.teacherUserId, teacherUserId)))
    .limit(1);
  if (!cls) {
    throw new Error('Classe introuvable ou accès non autorisé.');
  }

  let linkedChild: typeof parentChildren.$inferSelect | null = null;
  if (payload.familyLinkCode && payload.familyLinkCode.trim()) {
    const [found] = await db
      .select()
      .from(parentChildren)
      .where(eq(parentChildren.familyLinkCode, payload.familyLinkCode.trim().toUpperCase()))
      .limit(1);
    if (found) linkedChild = found;
  }

  let guardianApproved = false;
  if (linkedChild) {
    const [shareConsent] = await db
      .select()
      .from(parentalConsents)
      .where(
        and(
          eq(parentalConsents.parentUserId, linkedChild.parentUserId),
          eq(parentalConsents.childId, linkedChild.id),
          eq(parentalConsents.consentScope, 'teacher_sharing'),
        ),
      )
      .limit(1);
    guardianApproved = shareConsent?.granted === true && shareConsent?.consentSource === 'parent_action';
  }

  const [enrollment] = await db
    .insert(classEnrollments)
    .values({
      classId: cls.id,
      studentUserId: linkedChild?.linkedStudentUserId ?? null,
      parentUserId: linkedChild?.parentUserId ?? null,
      parentChildId: linkedChild?.id ?? null,
      studentName: payload.studentName.trim().slice(0, 80),
      gradeCode: cls.gradeCode,
      enrollmentStatus: 'active',
      guardianShareApproved: guardianApproved,
    })
    .onConflictDoUpdate({
      target: [classEnrollments.classId, classEnrollments.studentName],
      set: {
        parentUserId: linkedChild?.parentUserId ?? null,
        parentChildId: linkedChild?.id ?? null,
        studentUserId: linkedChild?.linkedStudentUserId ?? null,
        guardianShareApproved: guardianApproved,
      },
    })
    .returning();

  // Create pending submission slots for existing assignments in this class
  const existingAssignments = await db
    .select()
    .from(teacherAssignments)
    .where(eq(teacherAssignments.classId, cls.id));
  for (const a of existingAssignments) {
    await db
      .insert(homeworkSubmissions)
      .values({
        assignmentId: a.id,
        classId: cls.id,
        enrollmentId: enrollment.id,
        studentUserId: enrollment.studentUserId,
        status: 'assigned',
      })
      .onConflictDoNothing({
        target: [homeworkSubmissions.assignmentId, homeworkSubmissions.enrollmentId],
      });
  }

  await recordSensitiveAccessLog({
    actorUserId: teacherUserId,
    actorRole,
    actionType: 'ENROLL_STUDENT',
    resourceType: 'class_enrollments',
    resourceId: String(enrollment.id),
    targetLabel: `${enrollment.studentName} (${cls.name})`,
    details: `Inscription de l’élève dans la classe ${cls.name}.`,
  });

  return enrollment;
}

export async function createDetailedTeacherAssignment(
  teacherUserId: number,
  actorRole: string,
  payload: {
    classId: number;
    chapterSlug: string;
    subjectCode: string;
    assignmentType: 'exercice' | 'evaluation' | 'devoir';
    competencies: Array<{ code: string; title: string }>;
    maxScore?: number;
    title: string;
    dueDate: string;
    instructions?: string;
  },
) {
  const [cls] = await db
    .select()
    .from(classes)
    .where(and(eq(classes.id, payload.classId), eq(classes.teacherUserId, teacherUserId)))
    .limit(1);
  if (!cls) {
    throw new Error('Classe introuvable ou accès non autorisé.');
  }

  const [assignment] = await db
    .insert(teacherAssignments)
    .values({
      classId: cls.id,
      teacherUserId,
      chapterSlug: payload.chapterSlug,
      subjectCode: payload.subjectCode || 'francais',
      assignmentType: payload.assignmentType || 'devoir',
      competenciesJson: payload.competencies.slice(0, 6),
      maxScore: Math.max(10, Math.min(100, payload.maxScore ?? 100)),
      title: payload.title.trim().slice(0, 120),
      dueDate: payload.dueDate,
      instructions: (payload.instructions || '').slice(0, 600),
    })
    .returning();

  const roster = await db
    .select()
    .from(classEnrollments)
    .where(eq(classEnrollments.classId, cls.id));

  for (const enr of roster) {
    await db
      .insert(homeworkSubmissions)
      .values({
        assignmentId: assignment.id,
        classId: cls.id,
        enrollmentId: enr.id,
        studentUserId: enr.studentUserId,
        status: 'assigned',
      })
      .onConflictDoNothing({
        target: [homeworkSubmissions.assignmentId, homeworkSubmissions.enrollmentId],
      });
  }

  await recordSensitiveAccessLog({
    actorUserId: teacherUserId,
    actorRole,
    actionType: 'HOMEWORK_ASSIGNED',
    resourceType: 'teacher_assignments',
    resourceId: String(assignment.id),
    targetLabel: `${assignment.title} (${cls.name})`,
    details: `Affectation d’un(e) ${assignment.assignmentType} à ${roster.length} élève(s) pour le ${assignment.dueDate}.`,
  });

  return assignment;
}

export async function gradeTeacherSubmission(
  teacherUserId: number,
  actorRole: string,
  payload: {
    submissionId: number;
    scorePercent: number;
    weakCompetencies: string[];
    teacherComment?: string;
  },
) {
  const [sub] = await db
    .select()
    .from(homeworkSubmissions)
    .where(eq(homeworkSubmissions.id, payload.submissionId))
    .limit(1);
  if (!sub) {
    throw new Error('Copie ou devoir introuvable.');
  }

  const [cls] = await db
    .select()
    .from(classes)
    .where(and(eq(classes.id, sub.classId), eq(classes.teacherUserId, teacherUserId)))
    .limit(1);
  if (!cls) {
    throw new Error('Accès refusé : cette classe appartient à un autre enseignant.');
  }

  const cleanScore = Math.max(0, Math.min(100, Math.round(payload.scorePercent)));
  const now = new Date();

  const [updated] = await db
    .update(homeworkSubmissions)
    .set({
      status: 'graded',
      scorePercent: cleanScore,
      weakCompetenciesJson: payload.weakCompetencies.slice(0, 6),
      teacherComment: (payload.teacherComment || '').slice(0, 400),
      submittedAt: sub.submittedAt ?? now,
      gradedAt: now,
    })
    .where(eq(homeworkSubmissions.id, sub.id))
    .returning();

  // Sync result into childCompetencyRecords if enrollment links to a parentChild
  const [enr] = await db
    .select()
    .from(classEnrollments)
    .where(eq(classEnrollments.id, sub.enrollmentId))
    .limit(1);

  const [assign] = await db
    .select()
    .from(teacherAssignments)
    .where(eq(teacherAssignments.id, sub.assignmentId))
    .limit(1);

  if (enr?.parentChildId && assign) {
    const comps = assign.competenciesJson || [];
    for (const c of comps) {
      const isWeak = payload.weakCompetencies.includes(c.title) || payload.weakCompetencies.includes(c.code);
      const compScore = isWeak ? Math.min(55, cleanScore) : cleanScore;
      const compState = classifyCompetencyState({
        masteryScore: compScore,
        attemptsCount: 1,
        needsRemediation: isWeak,
      });
      await db
        .insert(childCompetencyRecords)
        .values({
          parentChildId: enr.parentChildId,
          subjectCode: assign.subjectCode,
          competencyCode: c.code,
          competencyTitle: c.title,
          status: compState,
          masteryScore: compScore,
          attemptsCount: 1,
          lastEvaluatedAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [childCompetencyRecords.parentChildId, childCompetencyRecords.competencyCode],
          set: {
            status: compState,
            masteryScore: compScore,
            attemptsCount: 2,
            lastEvaluatedAt: now,
            updatedAt: now,
          },
        });
    }
    await recordStudyActivity({
      studentUserId: enr.studentUserId,
      parentChildId: enr.parentChildId,
      gradeCode: cls.gradeCode,
      subjectCode: assign.subjectCode,
      activityType: assign.assignmentType === 'evaluation' ? 'evaluation' : 'homework',
      title: assign.title,
      competencyCode: comps[0]?.code || '',
      competencyTitle: comps[0]?.title || '',
      durationMinutes: 20,
      scorePercent: cleanScore,
    });
  }

  await recordSensitiveAccessLog({
    actorUserId: teacherUserId,
    actorRole,
    actionType: 'HOMEWORK_GRADED',
    resourceType: 'homework_submissions',
    resourceId: String(updated.id),
    targetLabel: `${enr?.studentName || 'Élève'} (${cls.name})`,
    details: `Correction enregistrée (${cleanScore}%) pour « ${assign?.title || 'Devoir'} ».`,
  });

  return updated;
}

export async function createPersonalizedLearningPath(
  teacherUserId: number,
  actorRole: string,
  payload: {
    classId: number;
    enrollmentId?: number | null;
    title: string;
    objective: string;
    subjectCode: string;
    competencies: string[];
    lessons: string[];
    dueDate?: string;
  },
) {
  const [cls] = await db
    .select()
    .from(classes)
    .where(and(eq(classes.id, payload.classId), eq(classes.teacherUserId, teacherUserId)))
    .limit(1);
  if (!cls) {
    throw new Error('Classe introuvable ou non autorisée.');
  }

  let targetLabel = `Classe ${cls.name}`;
  if (payload.enrollmentId) {
    const [enr] = await db
      .select()
      .from(classEnrollments)
      .where(
        and(eq(classEnrollments.id, payload.enrollmentId), eq(classEnrollments.classId, cls.id)),
      )
      .limit(1);
    if (!enr) {
      throw new Error('Élève introuvable dans cette classe.');
    }
    targetLabel = `${enr.studentName} (${cls.name})`;
  }

  const [created] = await db
    .insert(personalizedLearningPaths)
    .values({
      teacherUserId,
      classId: cls.id,
      enrollmentId: payload.enrollmentId ?? null,
      title: payload.title.trim().slice(0, 120),
      objective: payload.objective.trim().slice(0, 350),
      subjectCode: payload.subjectCode || 'francais',
      competenciesJson: payload.competencies.slice(0, 8),
      lessonsJson: payload.lessons.slice(0, 8),
      dueDate: payload.dueDate || '',
      status: 'active',
    })
    .returning();

  await recordSensitiveAccessLog({
    actorUserId: teacherUserId,
    actorRole,
    actionType: 'LEARNING_PATH_CREATED',
    resourceType: 'personalized_learning_paths',
    resourceId: String(created.id),
    targetLabel,
    details: `Création du parcours personnalisé « ${created.title} ».`,
  });

  return created;
}

export async function getTeacherClassAnalytics(params: {
  teacherUserId: number;
  actorRole: string;
  selectedClassId?: number;
  selectedEnrollmentId?: number;
}): Promise<TeacherClassAnalyticsPayload> {
  const teacherClasses = await db
    .select()
    .from(classes)
    .where(eq(classes.teacherUserId, params.teacherUserId))
    .orderBy(desc(classes.createdAt));

  const allEnrollments =
    teacherClasses.length > 0
      ? await db
          .select()
          .from(classEnrollments)
          .where(
            inArray(
              classEnrollments.classId,
              teacherClasses.map((c) => c.id),
            ),
          )
      : [];

  const allTeacherAssignments =
    teacherClasses.length > 0
      ? await db
          .select()
          .from(teacherAssignments)
          .where(eq(teacherAssignments.teacherUserId, params.teacherUserId))
          .orderBy(desc(teacherAssignments.createdAt))
      : [];

  const classesSummary = teacherClasses.map((c) => ({
    id: c.id,
    name: c.name,
    gradeCode: c.gradeCode,
    schoolYear: c.schoolYear,
    inviteCode: c.inviteCode,
    studentsCount: allEnrollments.filter((e) => e.classId === c.id).length,
    assignmentsCount: allTeacherAssignments.filter((a) => a.classId === c.id).length,
  }));

  const activeClass =
    teacherClasses.find((c) => c.id === params.selectedClassId) || teacherClasses[0] || null;

  const availableLessonsRows = await db
    .select({
      slug: pedagogicalLessons.slug,
      gradeCode: pedagogicalLessons.gradeCode,
      subjectCode: pedagogicalLessons.subjectCode,
      subjectLabel: pedagogicalLessons.subjectLabel,
      lessonTitle: pedagogicalLessons.lessonTitle,
      competenciesJson: pedagogicalLessons.competenciesJson,
    })
    .from(pedagogicalLessons)
    .limit(40);

  const availableLessons = availableLessonsRows.map((l) => ({
    slug: l.slug,
    gradeCode: l.gradeCode,
    subjectCode: l.subjectCode,
    subjectLabel: l.subjectLabel,
    lessonTitle: l.lessonTitle,
    competencies: (l.competenciesJson || []).map((c) => ({ code: c.code, title: c.title })),
  }));

  if (!activeClass) {
    const logsRows = await db
      .select()
      .from(sensitiveAccessLogs)
      .where(eq(sensitiveAccessLogs.actorUserId, params.teacherUserId))
      .orderBy(desc(sensitiveAccessLogs.createdAt))
      .limit(15);

    return {
      classes: classesSummary,
      selectedClassId: null,
      enrollments: [],
      assignments: [],
      learningPaths: [],
      classCompetencySummary: {
        acquiredCount: 0,
        inProgressCount: 0,
        toReinforceCount: 0,
        notEvaluatedCount: 0,
        classAverageScore: null,
        commonDifficulties: [],
      },
      selectedStudentDetail: null,
      availableLessons,
      sensitiveAccessLogs: logsRows.map((l) => ({
        id: l.id,
        actorRole: l.actorRole,
        actionType: l.actionType,
        resourceType: l.resourceType,
        targetLabel: l.targetLabel,
        details: l.details,
        createdAt: l.createdAt.toISOString(),
      })),
    };
  }

  const classRoster = allEnrollments.filter((e) => e.classId === activeClass.id);
  const classAssignments = allTeacherAssignments.filter((a) => a.classId === activeClass.id);

  const [classSubmissions, classPaths, baselineCompetencies] = await Promise.all([
    classAssignments.length > 0
      ? db
          .select()
          .from(homeworkSubmissions)
          .where(eq(homeworkSubmissions.classId, activeClass.id))
      : Promise.resolve([]),
    db
      .select()
      .from(personalizedLearningPaths)
      .where(eq(personalizedLearningPaths.classId, activeClass.id))
      .orderBy(desc(personalizedLearningPaths.createdAt)),
    getBaselineCompetenciesForGrade(activeClass.gradeCode),
  ]);

  const linkedStudentIds = classRoster
    .map((r) => r.studentUserId)
    .filter((id): id is number => id !== null);
  const linkedChildIds = classRoster
    .map((r) => r.parentChildId)
    .filter((id): id is number => id !== null);

  const [studentProgressAll, childCompAll, studentActivityAll] = await Promise.all([
    linkedStudentIds.length > 0
      ? db
          .select()
          .from(learningProgress)
          .where(inArray(learningProgress.studentUserId, linkedStudentIds))
      : Promise.resolve([]),
    linkedChildIds.length > 0
      ? db
          .select()
          .from(childCompetencyRecords)
          .where(inArray(childCompetencyRecords.parentChildId, linkedChildIds))
      : Promise.resolve([]),
    linkedStudentIds.length > 0 || linkedChildIds.length > 0
      ? db
          .select()
          .from(studyActivityLogs)
          .where(
            linkedStudentIds.length > 0 && linkedChildIds.length > 0
              ? or(
                  inArray(studyActivityLogs.studentUserId, linkedStudentIds),
                  inArray(studyActivityLogs.parentChildId, linkedChildIds),
                )
              : linkedStudentIds.length > 0
                ? inArray(studyActivityLogs.studentUserId, linkedStudentIds)
                : inArray(studyActivityLogs.parentChildId, linkedChildIds),
          )
          .orderBy(desc(studyActivityLogs.createdAt))
      : Promise.resolve([]),
  ]);

  const commonDiffMap = new Map<
    string,
    { competencyCode: string; competencyTitle: string; subjectLabel: string; count: number }
  >();

  let classAcquired = 0;
  let classInProgress = 0;
  let classToReinforce = 0;
  let classNotEvaluated = 0;
  const studentAverages: number[] = [];

  const enrollmentViews: ClassEnrollmentView[] = [];
  const studentCompetencyCache = new Map<number, ChildCompetencyItem[]>();

  for (const enr of classRoster) {
    const shareOk = enr.guardianShareApproved;
    const compMap = new Map<string, ChildCompetencyItem>();
    for (const base of baselineCompetencies) {
      compMap.set(base.competencyCode, {
        competencyCode: base.competencyCode,
        competencyTitle: base.competencyTitle,
        subjectCode: base.subjectCode,
        subjectLabel: base.subjectLabel,
        state: 'not_evaluated',
        masteryScore: null,
        attemptsCount: 0,
        lastEvaluatedAt: null,
      });
    }

    if (shareOk) {
      if (enr.parentChildId) {
        for (const rec of childCompAll.filter((c) => c.parentChildId === enr.parentChildId)) {
          compMap.set(rec.competencyCode, {
            competencyCode: rec.competencyCode,
            competencyTitle: rec.competencyTitle,
            subjectCode: rec.subjectCode,
            subjectLabel: getSubjectLabel(rec.subjectCode),
            state: classifyCompetencyState({
              status: rec.status,
              masteryScore: rec.masteryScore,
              attemptsCount: rec.attemptsCount,
            }),
            masteryScore: rec.attemptsCount > 0 ? rec.masteryScore : null,
            attemptsCount: rec.attemptsCount,
            lastEvaluatedAt: rec.lastEvaluatedAt ? rec.lastEvaluatedAt.toISOString() : null,
          });
        }
      }
      if (enr.studentUserId) {
        for (const lp of studentProgressAll.filter((p) => p.studentUserId === enr.studentUserId)) {
          compMap.set(lp.competencyCode, {
            competencyCode: lp.competencyCode,
            competencyTitle: lp.competencyTitle,
            subjectCode: lp.subjectCode,
            subjectLabel: getSubjectLabel(lp.subjectCode),
            state: classifyCompetencyState({
              status: lp.status,
              masteryScore: lp.attemptsCount > 0 ? lp.masteryScore : null,
              attemptsCount: lp.attemptsCount,
              needsRemediation: lp.needsRemediation,
            }),
            masteryScore: lp.attemptsCount > 0 ? lp.masteryScore : null,
            attemptsCount: lp.attemptsCount,
            lastEvaluatedAt: lp.lastPracticedAt ? lp.lastPracticedAt.toISOString() : null,
          });
        }
      }
    }

    const compList = Array.from(compMap.values());
    studentCompetencyCache.set(enr.id, compList);

    const acq = compList.filter((c) => c.state === 'acquired').length;
    const inp = compList.filter((c) => c.state === 'in_progress').length;
    const rei = compList.filter((c) => c.state === 'to_reinforce').length;
    const nev = compList.filter((c) => c.state === 'not_evaluated').length;

    classAcquired += acq;
    classInProgress += inp;
    classToReinforce += rei;
    classNotEvaluated += nev;

    for (const c of compList.filter((x) => x.state === 'to_reinforce')) {
      const existing = commonDiffMap.get(c.competencyCode) || {
        competencyCode: c.competencyCode,
        competencyTitle: c.competencyTitle,
        subjectLabel: c.subjectLabel,
        count: 0,
      };
      existing.count += 1;
      commonDiffMap.set(c.competencyCode, existing);
    }

    const enrSubs = classSubmissions.filter((s) => s.enrollmentId === enr.id);
    const gradedScores = enrSubs
      .map((s) => s.scorePercent)
      .filter((s): s is number => s !== null);
    const evaluatedCompScores = compList
      .map((c) => c.masteryScore)
      .filter((s): s is number => s !== null);
    const combinedScores = [...evaluatedCompScores, ...gradedScores];
    const masteryPercent =
      combinedScores.length > 0
        ? Math.round(combinedScores.reduce((a, b) => a + b, 0) / combinedScores.length)
        : null;
    if (masteryPercent !== null) studentAverages.push(masteryPercent);

    const weeklyMins = studentActivityAll
      .filter(
        (a) =>
          (enr.studentUserId && a.studentUserId === enr.studentUserId) ||
          (enr.parentChildId && a.parentChildId === enr.parentChildId),
      )
      .reduce((acc, a) => acc + a.durationMinutes, 0);

    enrollmentViews.push({
      id: enr.id,
      classId: enr.classId,
      studentUserId: enr.studentUserId ?? null,
      parentUserId: enr.parentUserId ?? null,
      parentChildId: enr.parentChildId ?? null,
      studentName: enr.studentName,
      gradeCode: enr.gradeCode,
      enrollmentStatus: enr.enrollmentStatus,
      guardianShareApproved: enr.guardianShareApproved,
      joinedAt: enr.joinedAt.toISOString(),
      masteryPercent,
      acquiredCount: acq,
      inProgressCount: inp,
      toReinforceCount: rei,
      notEvaluatedCount: nev,
      weeklyMinutes: weeklyMins,
      completedAssignmentsCount: enrSubs.filter((s) => s.status !== 'assigned').length,
    });
  }

  const assignmentViews: TeacherAssignmentDetailedView[] = classAssignments.map((a) => {
    const subs = classSubmissions.filter((s) => s.assignmentId === a.id);
    const scores = subs.map((s) => s.scorePercent).filter((s): s is number => s !== null);
    const weakCount = new Map<string, number>();
    for (const s of subs) {
      for (const w of s.weakCompetenciesJson || []) {
        weakCount.set(w, (weakCount.get(w) || 0) + 1);
      }
    }

    return {
      id: a.id,
      classId: a.classId,
      className: activeClass.name,
      chapterSlug: a.chapterSlug,
      subjectCode: a.subjectCode,
      subjectLabel: getSubjectLabel(a.subjectCode),
      assignmentType: (a.assignmentType as 'exercice' | 'evaluation' | 'devoir') || 'devoir',
      competenciesJson: a.competenciesJson || [],
      maxScore: a.maxScore || 100,
      title: a.title,
      dueDate: a.dueDate,
      instructions: a.instructions || '',
      createdAt: a.createdAt.toISOString(),
      submissionsTotal: subs.length,
      submittedCount: subs.filter((s) => s.status !== 'assigned').length,
      gradedCount: subs.filter((s) => s.status === 'graded').length,
      averageScorePercent:
        scores.length > 0 ? Math.round(scores.reduce((x, y) => x + y, 0) / scores.length) : null,
      commonDifficulties: Array.from(weakCount.entries())
        .map(([competencyLabel, studentsAffected]) => ({ competencyLabel, studentsAffected }))
        .sort((x, y) => y.studentsAffected - x.studentsAffected),
      submissions: subs.map((s) => {
        const enr = classRoster.find((r) => r.id === s.enrollmentId);
        return {
          id: s.id,
          enrollmentId: s.enrollmentId,
          studentName: enr?.studentName || 'Élève',
          status: (s.status as 'assigned' | 'submitted' | 'graded') || 'assigned',
          scorePercent: s.scorePercent ?? null,
          weakCompetenciesJson: s.weakCompetenciesJson || [],
          teacherComment: s.teacherComment || '',
          submittedAt: s.submittedAt ? s.submittedAt.toISOString() : null,
        };
      }),
    };
  });

  const learningPathsViews: PersonalizedLearningPathView[] = classPaths.map((p) => {
    const enr = p.enrollmentId ? classRoster.find((r) => r.id === p.enrollmentId) : null;
    return {
      id: p.id,
      classId: p.classId,
      enrollmentId: p.enrollmentId ?? null,
      targetStudentName: enr?.studentName ?? null,
      title: p.title,
      objective: p.objective,
      subjectCode: p.subjectCode,
      subjectLabel: getSubjectLabel(p.subjectCode),
      competenciesJson: p.competenciesJson || [],
      lessonsJson: p.lessonsJson || [],
      dueDate: p.dueDate || '',
      status: p.status,
      createdAt: p.createdAt.toISOString(),
    };
  });

  let selectedStudentDetail: TeacherClassAnalyticsPayload['selectedStudentDetail'] = null;
  if (params.selectedEnrollmentId) {
    const targetEnr = enrollmentViews.find((e) => e.id === params.selectedEnrollmentId);
    if (targetEnr) {
      const targetSubs = classSubmissions
        .filter((s) => s.enrollmentId === targetEnr.id)
        .map((s) => {
          const a = classAssignments.find((x) => x.id === s.assignmentId);
          return {
            assignmentId: s.assignmentId,
            assignmentTitle: a?.title || 'Devoir',
            dueDate: a?.dueDate || '',
            status: s.status,
            scorePercent: s.scorePercent ?? null,
          };
        });
      const targetActs = studentActivityAll
        .filter(
          (act) =>
            (targetEnr.studentUserId && act.studentUserId === targetEnr.studentUserId) ||
            (targetEnr.parentChildId && act.parentChildId === targetEnr.parentChildId),
        )
        .slice(0, 12)
        .map((a) => ({
          id: a.id,
          activityDate: a.activityDate,
          activityType: a.activityType as StudyActivityEntry['activityType'],
          subjectCode: a.subjectCode,
          subjectLabel: getSubjectLabel(a.subjectCode),
          title: a.title,
          competencyTitle: a.competencyTitle || '',
          durationMinutes: a.durationMinutes,
          scorePercent: a.scorePercent ?? null,
        }));

      selectedStudentDetail = {
        enrollment: targetEnr,
        competencies: studentCompetencyCache.get(targetEnr.id) || [],
        submissions: targetSubs,
        recentActivities: targetActs,
      };
    }
  }

  await recordSensitiveAccessLog({
    actorUserId: params.teacherUserId,
    actorRole: params.actorRole,
    actionType: params.selectedEnrollmentId ? 'VIEW_STUDENT_DETAIL' : 'VIEW_CLASS_DATA',
    resourceType: 'classes',
    resourceId: String(activeClass.id),
    targetLabel: activeClass.name,
    details: params.selectedEnrollmentId
      ? `Consultation du suivi individuel d’un élève de ${activeClass.name}.`
      : `Consultation du suivi collectif de la classe ${activeClass.name}.`,
  });

  const logsRows = await db
    .select()
    .from(sensitiveAccessLogs)
    .where(eq(sensitiveAccessLogs.actorUserId, params.teacherUserId))
    .orderBy(desc(sensitiveAccessLogs.createdAt))
    .limit(15);

  return {
    classes: classesSummary,
    selectedClassId: activeClass.id,
    enrollments: enrollmentViews,
    assignments: assignmentViews,
    learningPaths: learningPathsViews,
    classCompetencySummary: {
      acquiredCount: classAcquired,
      inProgressCount: classInProgress,
      toReinforceCount: classToReinforce,
      notEvaluatedCount: classNotEvaluated,
      classAverageScore:
        studentAverages.length > 0
          ? Math.round(studentAverages.reduce((a, b) => a + b, 0) / studentAverages.length)
          : null,
      commonDifficulties: Array.from(commonDiffMap.values())
        .map((d) => ({
          competencyCode: d.competencyCode,
          competencyTitle: d.competencyTitle,
          subjectLabel: d.subjectLabel,
          affectedStudents: d.count,
        }))
        .sort((a, b) => b.affectedStudents - a.affectedStudents)
        .slice(0, 6),
    },
    selectedStudentDetail,
    availableLessons,
    sensitiveAccessLogs: logsRows.map((l) => ({
      id: l.id,
      actorRole: l.actorRole,
      actionType: l.actionType,
      resourceType: l.resourceType,
      targetLabel: l.targetLabel,
      details: l.details,
      createdAt: l.createdAt.toISOString(),
    })),
  };
}

// ==================== MESSAGERIE SÉCURISÉE PARENTS <-> ENSEIGNANTS ====================

export async function getSecureMessagingThreads(
  userId: number,
  userRole: string,
): Promise<ParentTeacherThreadView[]> {
  // Find all enrollments where user is parent or teacher
  const teacherClasses =
    userRole === 'teacher' || userRole === 'admin'
      ? await db.select().from(classes).where(eq(classes.teacherUserId, userId))
      : [];

  const relevantEnrollments =
    userRole === 'teacher' || userRole === 'admin'
      ? teacherClasses.length > 0
        ? await db
            .select()
            .from(classEnrollments)
            .where(inArray(classEnrollments.classId, teacherClasses.map((c) => c.id)))
        : []
      : await db
          .select()
          .from(classEnrollments)
          .where(eq(classEnrollments.parentUserId, userId));

  const existingMsgs = await db
    .select()
    .from(parentTeacherMessages)
    .where(
      or(
        eq(parentTeacherMessages.parentUserId, userId),
        eq(parentTeacherMessages.teacherUserId, userId),
      ),
    )
    .orderBy(asc(parentTeacherMessages.createdAt));

  const classIds = Array.from(
    new Set([
      ...relevantEnrollments.map((e) => e.classId),
      ...existingMsgs.map((m) => m.classId),
    ]),
  );

  const classesList =
    classIds.length > 0
      ? await db.select().from(classes).where(inArray(classes.id, classIds))
      : [];

  const participantIds = Array.from(
    new Set([
      ...classesList.map((c) => c.teacherUserId),
      ...relevantEnrollments.map((e) => e.parentUserId).filter((x): x is number => x !== null),
      ...existingMsgs.map((m) => m.parentUserId),
      ...existingMsgs.map((m) => m.teacherUserId),
    ]),
  );

  const usersList =
    participantIds.length > 0
      ? await db
          .select({ id: users.id, displayName: users.displayName })
          .from(users)
          .where(inArray(users.id, participantIds))
      : [];

  const threadMap = new Map<string, ParentTeacherThreadView>();

  for (const enr of relevantEnrollments) {
    if (!enr.parentUserId) continue;
    const cls = classesList.find((c) => c.id === enr.classId);
    if (!cls) continue;
    const tKey = `cls-${cls.id}-p-${enr.parentUserId}-stu-${enr.studentName.toLowerCase().replace(/\s+/g, '_')}`;
    const tUser = usersList.find((u) => u.id === cls.teacherUserId);
    const pUser = usersList.find((u) => u.id === enr.parentUserId);

    if (!threadMap.has(tKey)) {
      threadMap.set(tKey, {
        threadKey: tKey,
        classId: cls.id,
        className: cls.name,
        gradeCode: cls.gradeCode,
        studentLabel: enr.studentName,
        teacherUserId: cls.teacherUserId,
        teacherName: tUser?.displayName || 'Enseignant SAVIA',
        parentUserId: enr.parentUserId,
        parentName: pUser?.displayName || 'Parent / Tuteur',
        unreadCount: 0,
        messages: [],
      });
    }
  }

  for (const msg of existingMsgs) {
    const cls = classesList.find((c) => c.id === msg.classId);
    const tUser = usersList.find((u) => u.id === msg.teacherUserId);
    const pUser = usersList.find((u) => u.id === msg.parentUserId);

    if (!threadMap.has(msg.threadKey)) {
      threadMap.set(msg.threadKey, {
        threadKey: msg.threadKey,
        classId: msg.classId,
        className: cls?.name || 'Classe SAVIA',
        gradeCode: cls?.gradeCode || 'CP',
        studentLabel: msg.studentLabel,
        teacherUserId: msg.teacherUserId,
        teacherName: tUser?.displayName || 'Enseignant SAVIA',
        parentUserId: msg.parentUserId,
        parentName: pUser?.displayName || 'Parent / Tuteur',
        unreadCount: 0,
        messages: [],
      });
    }

    const th = threadMap.get(msg.threadKey)!;
    if (!msg.isRead && msg.senderUserId !== userId) {
      th.unreadCount += 1;
    }
    th.messages.push({
      id: msg.id,
      senderUserId: msg.senderUserId,
      senderRole: msg.senderRole === 'teacher' ? 'teacher' : 'parent',
      senderName: msg.senderName,
      subject: msg.subject,
      body: msg.body,
      isRead: msg.isRead,
      createdAt: msg.createdAt.toISOString(),
    });
  }

  return Array.from(threadMap.values());
}

export async function sendSecureParentTeacherMessage(params: {
  senderUserId: number;
  senderRole: 'parent' | 'teacher';
  senderName: string;
  classId: number;
  parentUserId: number;
  teacherUserId: number;
  studentLabel: string;
  subject: string;
  body: string;
}) {
  // Verify class exists and teacherUserId owns it
  const [cls] = await db
    .select()
    .from(classes)
    .where(and(eq(classes.id, params.classId), eq(classes.teacherUserId, params.teacherUserId)))
    .limit(1);
  if (!cls) {
    throw new Error('Classe ou enseignant introuvable.');
  }

  // Verify sender is one of the two legitimate thread participants
  if (
    (params.senderRole === 'parent' && params.senderUserId !== params.parentUserId) ||
    (params.senderRole === 'teacher' && params.senderUserId !== params.teacherUserId)
  ) {
    throw new Error('Accès refusé à cette conversation.');
  }

  // Verify student link exists between this parentUserId and this classId
  const [link] = await db
    .select()
    .from(classEnrollments)
    .where(
      and(
        eq(classEnrollments.classId, cls.id),
        eq(classEnrollments.parentUserId, params.parentUserId),
      ),
    )
    .limit(1);
  if (!link) {
    throw new Error('Aucun lien élève vérifié entre cette famille et cette classe.');
  }

  const threadKey = `cls-${cls.id}-p-${params.parentUserId}-stu-${params.studentLabel.toLowerCase().replace(/\s+/g, '_')}`;

  const [msg] = await db
    .insert(parentTeacherMessages)
    .values({
      threadKey,
      classId: cls.id,
      teacherUserId: params.teacherUserId,
      parentUserId: params.parentUserId,
      studentLabel: params.studentLabel.slice(0, 80),
      senderUserId: params.senderUserId,
      senderRole: params.senderRole,
      senderName: params.senderName.slice(0, 80),
      subject: params.subject.trim().slice(0, 120),
      body: params.body.trim().slice(0, 1500),
      isRead: false,
    })
    .returning();

  await recordSensitiveAccessLog({
    actorUserId: params.senderUserId,
    actorRole: params.senderRole,
    actionType: 'MESSAGE_SENT',
    resourceType: 'parent_teacher_messages',
    resourceId: String(msg.id),
    targetLabel: `${params.studentLabel} (${cls.name})`,
    details: `Message sécurisé envoyé (${params.subject.slice(0, 60)}).`,
  });

  return msg;
}
