import { randomBytes } from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  assessments,
  auditLogs,
  chapters,
  classes,
  curricula,
  curriculumVersions,
  grades,
  learningProgress,
  learningResources,
  parentChildren,
  parentalConsents,
  parentProfiles,
  payments,
  schools,
  studentProfiles,
  subjects,
  subscriptions,
  teacherAssignments,
  teacherProfiles,
  users,
} from './schema.ts';
import { COMPLETE_CHAPTERS, GRADES, SUBJECTS, TUNISIA_HOMOLOGATED_SCHOOLS } from '../data/curriculumCatalog.ts';

let _catalogSeeded = false;

export async function ensureReferenceCatalogSeeded(): Promise<void> {
  if (_catalogSeeded) return;
  try {
    const existingGrades = await db.select().from(grades).limit(1);
    if (existingGrades.length === 0) {
      for (let i = 0; i < GRADES.length; i++) {
        const g = GRADES[i];
        await db
          .insert(grades)
          .values({
            code: g.code,
            label: g.label,
            cycle: g.cycle,
            orderIndex: i + 1,
          })
          .onConflictDoNothing();
      }
    }

    const existingSubjects = await db.select().from(subjects).limit(1);
    if (existingSubjects.length === 0) {
      for (const s of SUBJECTS) {
        await db
          .insert(subjects)
          .values({
            code: s.code,
            name: s.name,
            cycle: s.cycles.join(','),
            colorHex: s.accentColor,
          })
          .onConflictDoNothing();
      }
    }

    const existingCurricula = await db.select().from(curricula).limit(1);
    if (existingCurricula.length === 0) {
      const [c] = await db
        .insert(curricula)
        .values({
          code: 'FR-TN-2026',
          name: 'Programme Éducation nationale française — Établissements homologués en Tunisie',
          country: 'Tunisie',
          referenceSystem: 'Éducation nationale française',
          active: true,
        })
        .onConflictDoNothing()
        .returning();

      if (c) {
        await db.insert(curriculumVersions).values({
          curriculumId: c.id,
          versionLabel: 'v1.0 — Référentiel initial CP–Terminale',
          schoolYear: '2026-2027',
        });
      }
    }

    const existingSchools = await db.select().from(schools).limit(1);
    if (existingSchools.length === 0) {
      for (const sc of TUNISIA_HOMOLOGATED_SCHOOLS) {
        await db.insert(schools).values({
          name: sc.name,
          city: sc.city,
          country: 'Tunisie',
          curriculumType: sc.curriculumType,
          isHomologated: true,
        });
      }
    }

    for (let i = 0; i < COMPLETE_CHAPTERS.length; i++) {
      const ch = COMPLETE_CHAPTERS[i];
      await db
        .insert(chapters)
        .values({
          slug: ch.slug,
          gradeCode: ch.gradeCode,
          subjectCode: ch.subjectCode,
          title: ch.title,
          orderIndex: i + 1,
          durationMinutes: ch.durationMinutes,
          publicationStatus: ch.publicationStatus,
          isCompleteContent: ch.isCompleteContent,
          summaryText: ch.presentation,
          objectivesJson: ch.objectives,
        })
        .onConflictDoNothing();
    }

    _catalogSeeded = true;
  } catch (error) {
    console.error('Error seeding reference catalog:', error);
  }
}

export async function getOrCreateUserAccount(uid: string, email: string, displayName?: string) {
  try {
    await ensureReferenceCatalogSeeded();
    const cleanName = (displayName || email.split('@')[0] || 'Apprenant SAVIA').slice(0, 80);
    const [user] = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: cleanName,
        role: 'student',
        preferredCycle: 'college',
        privacyPolicyAccepted: true,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, updatedAt: new Date() },
      })
      .returning();

    const existingStudent = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, user.id))
      .limit(1);

    if (existingStudent.length === 0) {
      await db.insert(studentProfiles).values({
        userId: user.id,
        gradeCode: '4e',
        cycle: 'college',
      });
    }

    const existingSub = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, user.id))
      .limit(1);

    if (existingSub.length === 0) {
      await db.insert(subscriptions).values({
        userId: user.id,
        planCode: 'free',
        status: 'active',
        currency: 'TND',
        priceMonthly: 0,
      });
    }

    return user;
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Impossible de synchroniser votre profil.', { cause: error });
  }
}

export async function getFullAccountBundle(uid: string) {
  try {
    const [user] = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!user) return null;

    const [studentProfile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, user.id))
      .limit(1);

    const [parentProfile] = await db
      .select()
      .from(parentProfiles)
      .where(eq(parentProfiles.userId, user.id))
      .limit(1);

    const [teacherProfile] = await db
      .select()
      .from(teacherProfiles)
      .where(eq(teacherProfiles.userId, user.id))
      .limit(1);

    const progress = await db
      .select()
      .from(learningProgress)
      .where(eq(learningProgress.studentUserId, user.id))
      .orderBy(desc(learningProgress.lastPracticedAt));

    const userAssessments = await db
      .select()
      .from(assessments)
      .where(eq(assessments.studentUserId, user.id))
      .orderBy(desc(assessments.completedAt))
      .limit(20);

    const resources = await db
      .select()
      .from(learningResources)
      .where(eq(learningResources.ownerUserId, user.id))
      .orderBy(desc(learningResources.createdAt))
      .limit(20);

    const [subscription] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, user.id))
      .orderBy(desc(subscriptions.startedAt))
      .limit(1);

    const children = await db
      .select()
      .from(parentChildren)
      .where(eq(parentChildren.parentUserId, user.id))
      .orderBy(desc(parentChildren.createdAt));

    const teacherClasses = await db
      .select()
      .from(classes)
      .where(eq(classes.teacherUserId, user.id))
      .orderBy(desc(classes.createdAt));

    const assignments = await db
      .select()
      .from(teacherAssignments)
      .where(eq(teacherAssignments.teacherUserId, user.id))
      .orderBy(desc(teacherAssignments.createdAt));

    return {
      user,
      studentProfile,
      parentProfile,
      teacherProfile,
      progress,
      assessments: userAssessments,
      resources,
      subscription,
      children,
      teacherClasses,
      assignments,
    };
  } catch (error) {
    console.error('Failed to get full account bundle:', error);
    throw new Error('Erreur lors du chargement du tableau de bord.', { cause: error });
  }
}

export async function updateUserRoleAndGrade(
  userId: number,
  payload: {
    gradeCode?: string;
    displayName?: string;
    weeklyGoalMinutes?: number;
    specialties?: string[];
  },
) {
  try {
    const gradeMeta = GRADES.find((g) => g.code === payload.gradeCode);

    const userUpdates: Record<string, unknown> = { updatedAt: new Date() };
    if (payload.displayName && payload.displayName.trim().length > 1) {
      userUpdates.displayName = payload.displayName.trim().slice(0, 80);
    }
    if (gradeMeta) {
      userUpdates.preferredCycle = gradeMeta.cycle;
    }

    const [updatedUser] = await db
      .update(users)
      .set(userUpdates)
      .where(eq(users.id, userId))
      .returning();

    if (gradeMeta || typeof payload.weeklyGoalMinutes === 'number' || Array.isArray(payload.specialties)) {
      const spUpdates: Record<string, unknown> = { updatedAt: new Date() };
      if (gradeMeta) {
        spUpdates.gradeCode = gradeMeta.code;
        spUpdates.cycle = gradeMeta.cycle;
      }
      if (typeof payload.weeklyGoalMinutes === 'number' && payload.weeklyGoalMinutes >= 30) {
        spUpdates.weeklyGoalMinutes = Math.min(1200, Math.round(payload.weeklyGoalMinutes));
      }
      if (Array.isArray(payload.specialties)) {
        spUpdates.specialtiesJson = payload.specialties.slice(0, 4);
      }
      await db.update(studentProfiles).set(spUpdates).where(eq(studentProfiles.userId, userId));
    }

    await db.insert(auditLogs).values({
      actorUserId: userId,
      action: 'PROFILE_UPDATE',
      targetType: 'users',
      targetId: String(userId),
      details: `Mise à jour des informations de profil (classe ${payload.gradeCode ?? 'inchangée'})`,
    });

    return updatedUser;
  } catch (error) {
    console.error('Failed to update user profile:', error);
    throw new Error('Impossible de mettre à jour votre profil.', { cause: error });
  }
}

/**
 * Adaptive mastery engine:
 * A competency is NEVER marked 'mastered' after a single exercise!
 * Requires at least 2 consecutive successful demonstrations and masteryScore >= 80.
 */
export async function recordCompetencyAttempt(
  studentUserId: number,
  payload: {
    chapterSlug: string;
    competencyCode: string;
    competencyTitle: string;
    isCorrect: boolean;
    xpEarned: number;
  },
) {
  try {
    const existing = await db
      .select()
      .from(learningProgress)
      .where(
        and(
          eq(learningProgress.studentUserId, studentUserId),
          eq(learningProgress.chapterSlug, payload.chapterSlug),
          eq(learningProgress.competencyCode, payload.competencyCode),
        ),
      )
      .limit(1);

    const now = new Date();
    let row;

    if (existing.length === 0) {
      const consecutiveSuccesses = payload.isCorrect ? 1 : 0;
      const masteryScore = payload.isCorrect ? 55 : 25;
      // Never mastered on first attempt!
      const status = 'in_progress';
      const nextReviewAt = new Date(now.getTime() + (payload.isCorrect ? 3 : 1) * 24 * 60 * 60 * 1000);

      const [inserted] = await db
        .insert(learningProgress)
        .values({
          studentUserId,
          chapterSlug: payload.chapterSlug,
          competencyCode: payload.competencyCode,
          competencyTitle: payload.competencyTitle,
          status,
          masteryScore,
          attemptsCount: 1,
          consecutiveSuccesses,
          nextReviewAt,
          lastPracticedAt: now,
        })
        .returning();
      row = inserted;
    } else {
      const current = existing[0];
      const consecutiveSuccesses = payload.isCorrect ? current.consecutiveSuccesses + 1 : 0;
      const masteryScore = payload.isCorrect
        ? Math.min(100, current.masteryScore + 25)
        : Math.max(15, current.masteryScore - 15);
      const status =
        consecutiveSuccesses >= 2 && masteryScore >= 80 ? 'mastered' : 'in_progress';
      const daysUntilReview = status === 'mastered' ? 7 : payload.isCorrect ? 3 : 1;
      const nextReviewAt = new Date(now.getTime() + daysUntilReview * 24 * 60 * 60 * 1000);

      const [updated] = await db
        .update(learningProgress)
        .set({
          status,
          masteryScore,
          attemptsCount: current.attemptsCount + 1,
          consecutiveSuccesses,
          nextReviewAt,
          lastPracticedAt: now,
        })
        .where(eq(learningProgress.id, current.id))
        .returning();
      row = updated;
    }

    if (payload.xpEarned > 0) {
      const [sp] = await db
        .select()
        .from(studentProfiles)
        .where(eq(studentProfiles.userId, studentUserId))
        .limit(1);
      if (sp) {
        const nextXp = sp.xpPoints + payload.xpEarned;
        const nextLevel = Math.floor(nextXp / 150) + 1;
        await db
          .update(studentProfiles)
          .set({
            xpPoints: nextXp,
            starsCount: sp.starsCount + (payload.isCorrect ? 1 : 0),
            levelNumber: nextLevel,
            weeklyDoneMinutes: sp.weeklyDoneMinutes + 5,
            updatedAt: now,
          })
          .where(eq(studentProfiles.id, sp.id));
      }
    }

    return row;
  } catch (error) {
    console.error('Failed to record competency attempt:', error);
    throw new Error('Impossible d’enregistrer la progression.', { cause: error });
  }
}

export async function recordAssessmentResult(
  studentUserId: number,
  payload: {
    chapterSlug: string;
    title: string;
    scorePercent: number;
    totalQuestions: number;
    correctCount: number;
    durationSeconds: number;
  },
) {
  try {
    const [inserted] = await db
      .insert(assessments)
      .values({
        studentUserId,
        chapterSlug: payload.chapterSlug,
        title: payload.title,
        scorePercent: payload.scorePercent,
        totalQuestions: payload.totalQuestions,
        correctCount: payload.correctCount,
        durationSeconds: payload.durationSeconds,
      })
      .returning();

    return inserted;
  } catch (error) {
    console.error('Failed to record assessment:', error);
    throw new Error('Impossible d’enregistrer le bilan.', { cause: error });
  }
}

export async function saveGeneratedResource(
  ownerUserId: number,
  payload: {
    gradeCode: string;
    subjectCode: string;
    resourceType: string;
    title: string;
    contentJson: Record<string, unknown>;
    uncertaintyNotice: string;
  },
) {
  try {
    const [inserted] = await db
      .insert(learningResources)
      .values({
        ownerUserId,
        gradeCode: payload.gradeCode,
        subjectCode: payload.subjectCode,
        resourceType: payload.resourceType,
        title: payload.title,
        contentJson: payload.contentJson,
        uncertaintyNotice: payload.uncertaintyNotice,
      })
      .returning();
    return inserted;
  } catch (error) {
    console.error('Failed to save learning resource:', error);
    throw new Error('Impossible de sauvegarder la ressource générée.', { cause: error });
  }
}

export async function addParentChild(
  parentUserId: number,
  payload: { childName: string; gradeCode: string; schoolName?: string },
) {
  try {
    const [inserted] = await db
      .insert(parentChildren)
      .values({
        parentUserId,
        childName: payload.childName.trim().slice(0, 60),
        gradeCode: payload.gradeCode,
        schoolName: (payload.schoolName || 'Établissement français en Tunisie').slice(0, 100),
      })
      .returning();
    return inserted;
  } catch (error) {
    console.error('Failed to add parent child:', error);
    throw new Error('Impossible d’ajouter cet enfant.', { cause: error });
  }
}

export async function toggleChildTutorPermission(parentUserId: number, childId: number, tutorAllowed: boolean) {
  try {
    return await db.transaction(async (tx) => {
      const [child] = await tx
        .select({ id: parentChildren.id, childName: parentChildren.childName })
        .from(parentChildren)
        .where(and(eq(parentChildren.id, childId), eq(parentChildren.parentUserId, parentUserId)))
        .limit(1);

      if (!child) {
        throw new Error('Enfant introuvable dans votre espace familial.');
      }

      const now = new Date();
      const [updated] = await tx
        .update(parentChildren)
        .set({ tutorAllowed })
        .where(and(eq(parentChildren.id, childId), eq(parentChildren.parentUserId, parentUserId)))
        .returning();

      // This legacy parent toggle is itself an authenticated, ownership-checked
      // parent action. Keep the granular consent ledger authoritative and in
      // sync; data_processing consent remains a separate mandatory gate.
      await tx
        .insert(parentalConsents)
        .values({
          parentUserId,
          childId,
          consentScope: 'ai_tutor',
          granted: tutorAllowed,
          consentSource: 'parent_action',
          consentVersion: 'SAVIA-RGPD-TN-2026.1',
          guardianDeclaration: 'Consentement explicite effectué par le parent ou tuteur légal authentifié dans SAVIA.',
          grantedAt: tutorAllowed ? now : null,
          revokedAt: tutorAllowed ? null : now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [
            parentalConsents.parentUserId,
            parentalConsents.childId,
            parentalConsents.consentScope,
          ],
          set: {
            granted: tutorAllowed,
            consentSource: 'parent_action',
            guardianDeclaration: 'Consentement explicite effectué par le parent ou tuteur légal authentifié dans SAVIA.',
            grantedAt: tutorAllowed ? now : null,
            revokedAt: tutorAllowed ? null : now,
            updatedAt: now,
          },
        });

      await tx.insert(auditLogs).values({
        actorUserId: parentUserId,
        action: 'PARENTAL_CONSENT_UPDATED',
        targetType: 'parental_consents',
        targetId: `${childId}:ai_tutor`,
        details: `Consentement « ai_tutor » ${tutorAllowed ? 'accordé' : 'révoqué'} pour ${child.childName} via le réglage parental historique.`,
      });

      return updated;
    });
  } catch (error) {
    console.error('Failed to update child permission:', error);
    throw new Error('Impossible de modifier l’autorisation.', { cause: error });
  }
}

export async function createTeacherClass(
  teacherUserId: number,
  payload: { name: string; gradeCode: string },
) {
  try {
    const inviteCode = `SAVIA-${randomBytes(5).toString('hex').toUpperCase()}`;
    const [inserted] = await db
      .insert(classes)
      .values({
        teacherUserId,
        name: payload.name.trim().slice(0, 80),
        gradeCode: payload.gradeCode,
        inviteCode,
      })
      .returning();
    return inserted;
  } catch (error) {
    console.error('Failed to create teacher class:', error);
    throw new Error('Impossible de créer la classe.', { cause: error });
  }
}

export async function createTeacherAssignment(
  teacherUserId: number,
  payload: {
    classId: number;
    chapterSlug: string;
    title: string;
    dueDate: string;
    instructions?: string;
  },
) {
  try {
    const [ownedClass] = await db
      .select()
      .from(classes)
      .where(and(eq(classes.id, payload.classId), eq(classes.teacherUserId, teacherUserId)))
      .limit(1);
    if (!ownedClass) {
      throw new Error('Classe introuvable ou non autorisée.');
    }

    const [inserted] = await db
      .insert(teacherAssignments)
      .values({
        classId: payload.classId,
        teacherUserId,
        chapterSlug: payload.chapterSlug,
        title: payload.title.trim().slice(0, 120),
        dueDate: payload.dueDate,
        instructions: (payload.instructions || '').slice(0, 500),
      })
      .returning();
    return inserted;
  } catch (error) {
    console.error('Failed to create teacher assignment:', error);
    throw new Error('Impossible d’assigner ce devoir.', { cause: error });
  }
}

export async function getAdminOverview() {
  try {
    await ensureReferenceCatalogSeeded();
    const allChapters = await db.select().from(chapters).orderBy(chapters.orderIndex);
    const allSchools = await db.select().from(schools);
    const allCurricula = await db.select().from(curricula);
    const recentLogs = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(25);
    const allUsers = await db
      .select({
        id: users.id,
        displayName: users.displayName,
        email: users.email,
        role: users.role,
        preferredCycle: users.preferredCycle,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt))
      .limit(30);

    return {
      chapters: allChapters,
      schools: allSchools,
      curricula: allCurricula,
      auditLogs: recentLogs,
      users: allUsers,
    };
  } catch (error) {
    console.error('Failed to fetch admin overview:', error);
    throw new Error('Erreur lors du chargement du back-office.', { cause: error });
  }
}

export async function updateChapterPublicationStatus(
  actorUserId: number,
  chapterId: number,
  status: 'published' | 'review' | 'draft',
) {
  try {
    const [updated] = await db
      .update(chapters)
      .set({ publicationStatus: status })
      .where(eq(chapters.id, chapterId))
      .returning();

    await db.insert(auditLogs).values({
      actorUserId,
      action: 'CHAPTER_VALIDATION',
      targetType: 'chapters',
      targetId: String(chapterId),
      details: `Statut éditorial modifié vers : ${status}`,
    });
    return updated;
  } catch (error) {
    console.error('Failed to update chapter status:', error);
    throw new Error('Impossible de modifier le statut du chapitre.', { cause: error });
  }
}

export async function updateSubscriptionPlan(
  userId: number,
  planCode: string,
  currency: 'TND' | 'EUR',
) {
  const pricingTnd: Record<string, number> = {
    free: 0,
    student: 29,
    family: 49,
    premium: 69,
    teacher: 39,
    school: 450,
  };
  const priceTnd = pricingTnd[planCode] ?? 0;
  const price = currency === 'EUR' ? Math.round(priceTnd / 3.35) : priceTnd;

  try {
    const [sub] = await db
      .insert(subscriptions)
      .values({
        userId,
        planCode,
        status: 'active',
        currency,
        priceMonthly: price,
      })
      .returning();

    await db.insert(payments).values({
      subscriptionId: sub.id,
      userId,
      amount: price,
      currency,
      status: 'en_attente_prestataire',
      invoiceRef: `SAVIA-${Date.now().toString().slice(-6)}`,
      description: `Sélection d'offre ${planCode} (${price} ${currency}/mois — paiement en ligne non simulé)`,
    });

    await db.insert(auditLogs).values({
      actorUserId: userId,
      action: 'SUBSCRIPTION_INTENT',
      targetType: 'subscriptions',
      targetId: String(sub.id),
      details: `Offre ${planCode} enregistrée (${price} ${currency})`,
    });

    return sub;
  } catch (error) {
    console.error('Failed to update subscription:', error);
    throw new Error('Impossible de mettre à jour l’offre.', { cause: error });
  }
}

export async function deleteAccountAndData(userId: number) {
  try {
    await db.delete(users).where(eq(users.id, userId));
    return { deleted: true };
  } catch (error) {
    console.error('Failed to delete account:', error);
    throw new Error('Impossible de supprimer le compte.', { cause: error });
  }
}

export async function createCustomChapter(
  actorUserId: number,
  payload: {
    gradeCode: string;
    subjectCode: string;
    title: string;
    summaryText: string;
    publicationStatus: 'draft' | 'review' | 'published';
  },
) {
  try {
    const slug = `${payload.gradeCode.toLowerCase()}-${payload.subjectCode}-${Date.now().toString().slice(-5)}`;
    const [inserted] = await db
      .insert(chapters)
      .values({
        slug,
        gradeCode: payload.gradeCode,
        subjectCode: payload.subjectCode,
        title: payload.title.trim().slice(0, 120),
        durationMinutes: 30,
        publicationStatus: payload.publicationStatus,
        isCompleteContent: false,
        summaryText: payload.summaryText.trim().slice(0, 1000),
        objectivesJson: ['Comprendre les notions clés du chapitre', 'S’entraîner avec des exercices guidés'],
      })
      .returning();

    await db.insert(auditLogs).values({
      actorUserId,
      action: 'CHAPTER_CREATED',
      targetType: 'chapters',
      targetId: String(inserted.id),
      details: `Nouveau chapitre « ${inserted.title} » (${inserted.gradeCode}) créé avec statut ${inserted.publicationStatus}`,
    });

    return inserted;
  } catch (error) {
    console.error('Failed to create custom chapter:', error);
    throw new Error('Impossible de créer ce chapitre.', { cause: error });
  }
}
