import { and, desc, eq, gte, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  aiUsageLogs,
  assessments,
  auditLogs,
  billingInvoices,
  blogPosts,
  campusExamAttempts,
  campusOrientationProfiles,
  campusPreferences,
  commercialPlans,
  learningProgress,
  learningResources,
  parentChildren,
  parentalConsents,
  payments,
  renewalNotifications,
  sensitiveAccessLogs,
  studentGamificationProfiles,
  studentProfiles,
  subscriptions,
  tutorAdaptiveProfiles,
  users,
} from './schema.ts';
import { INITIAL_BLOG_ARTICLES } from '../data/marketingContent.ts';
import {
  countConfiguredLiveProviders,
  getPaymentProviderAdapter,
  listPaymentProviderStatuses,
} from '../services/paymentProviders.ts';
import type {
  AdminCommercialOverviewPayload,
  AdminUserRow,
  BillingCycle,
  BillingOverviewPayload,
  BlogPostView,
  CommercialAccessRules,
  CommercialPlanView,
  PaymentProviderCode,
  SystemMonitoringSnapshot,
  UserRole,
} from '../types/savia.ts';

let _commercialSeeded = false;
let _blogSeeded = false;

const DEFAULT_PLANS: Array<{
  code: string;
  nameFr: string;
  nameAr: string;
  nameEn: string;
  taglineFr: string;
  descriptionFr: string;
  priceMonthlyTnd: number;
  priceAnnualTnd: number;
  priceMonthlyEur: number;
  priceAnnualEur: number;
  trialDays: number;
  maxChildren: number;
  aiDailyQuota: number;
  aiMonthlyTokenBudget: number;
  featuresJson: string[];
  accessRulesJson: CommercialAccessRules;
  isHighlighted: boolean;
  orderIndex: number;
}> = [
  {
    code: 'decouverte',
    nameFr: 'SAVIA Découverte',
    nameAr: 'سافيا اكتشاف',
    nameEn: 'SAVIA Discovery',
    taglineFr: 'Pour explorer la méthode gratuitement',
    descriptionFr:
      'Accès limité aux cours sélectionnés, exercices de découverte, progression de base et quota initial SAVIA IA.',
    priceMonthlyTnd: 0,
    priceAnnualTnd: 0,
    priceMonthlyEur: 0,
    priceAnnualEur: 0,
    trialDays: 0,
    maxChildren: 1,
    aiDailyQuota: 5,
    aiMonthlyTokenBudget: 20000,
    featuresJson: [
      'Accès limité aux cours de découverte (CP à Terminale)',
      'Exercices de découverte corrigés',
      'Suivi de progression de base par chapitre',
      'Accès limité à SAVIA IA (quota quotidien configurable)',
      'Zéro publicité comportementale',
    ],
    accessRulesJson: {
      fullCourses: false,
      unlimitedExercises: false,
      personalizedPaths: false,
      parentReports: false,
      examPrep: false,
      aiGenerator: false,
    },
    isHighlighted: false,
    orderIndex: 1,
  },
  {
    code: 'premium',
    nameFr: 'SAVIA Premium',
    nameAr: 'سافيا بريميوم',
    nameEn: 'SAVIA Premium',
    taglineFr: 'L’accompagnement complet pour 1 élève',
    descriptionFr:
      'Accès complet aux cours, exercices illimités dans les limites d’usage raisonnables, tuteur IA étendu, parcours personnalisés, rapports et préparation aux examens.',
    priceMonthlyTnd: 35,
    priceAnnualTnd: 336,
    priceMonthlyEur: 12,
    priceAnnualEur: 115,
    trialDays: 14,
    maxChildren: 1,
    aiDailyQuota: 40,
    aiMonthlyTokenBudget: 250000,
    featuresJson: [
      'Accès complet aux cours SAVIA Kids & SAVIA Campus',
      'Exercices illimités (usage raisonnable)',
      'Tuteur IA Savi / Savia avec quota quotidien étendu',
      'Parcours personnalisés et remédiation adaptative',
      'Rapports de progression détaillés',
      'Préparation Brevet, EAF & Baccalauréat + générateur IA',
    ],
    accessRulesJson: {
      fullCourses: true,
      unlimitedExercises: true,
      personalizedPaths: true,
      parentReports: true,
      examPrep: true,
      aiGenerator: true,
    },
    isHighlighted: true,
    orderIndex: 2,
  },
  {
    code: 'famille',
    nameFr: 'SAVIA Famille',
    nameAr: 'سافيا العائلة',
    nameEn: 'SAVIA Family',
    taglineFr: 'Tout Premium pour toute la fratrie',
    descriptionFr:
      'Gestion de plusieurs enfants, tableau de bord parental complet, suivi individuel et accès Premium étendu aux enfants rattachés.',
    priceMonthlyTnd: 59,
    priceAnnualTnd: 564,
    priceMonthlyEur: 19,
    priceAnnualEur: 180,
    trialDays: 14,
    maxChildren: 4,
    aiDailyQuota: 100,
    aiMonthlyTokenBudget: 600000,
    featuresJson: [
      'Jusqu’à 4 profils enfants rattachés (configurable)',
      'Tableau de bord parental professionnel inclus',
      'Suivi individuel et rapports quotidiens / hebdo / mensuels',
      'Fonctionnalités Premium étendues à chaque enfant',
      'Contrôle parental granulaire de SAVIA IA',
      'Messagerie sécurisée parent ↔ enseignant',
    ],
    accessRulesJson: {
      fullCourses: true,
      unlimitedExercises: true,
      personalizedPaths: true,
      parentReports: true,
      examPrep: true,
      aiGenerator: true,
    },
    isHighlighted: false,
    orderIndex: 3,
  },
];

function serializePlan(row: typeof commercialPlans.$inferSelect): CommercialPlanView {
  return {
    id: row.id,
    code: row.code,
    nameFr: row.nameFr,
    nameAr: row.nameAr,
    nameEn: row.nameEn,
    taglineFr: row.taglineFr,
    descriptionFr: row.descriptionFr,
    priceMonthlyTnd: row.priceMonthlyTnd,
    priceAnnualTnd: row.priceAnnualTnd,
    priceMonthlyEur: row.priceMonthlyEur,
    priceAnnualEur: row.priceAnnualEur,
    trialDays: row.trialDays,
    maxChildren: row.maxChildren,
    aiDailyQuota: row.aiDailyQuota,
    aiMonthlyTokenBudget: row.aiMonthlyTokenBudget,
    featuresJson: Array.isArray(row.featuresJson) ? row.featuresJson : [],
    accessRulesJson: row.accessRulesJson,
    isHighlighted: row.isHighlighted,
    active: row.active,
    orderIndex: row.orderIndex,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function ensureCommercialPlansSeeded(): Promise<void> {
  if (_commercialSeeded) return;
  try {
    for (const plan of DEFAULT_PLANS) {
      await db
        .insert(commercialPlans)
        .values({
          code: plan.code,
          nameFr: plan.nameFr,
          nameAr: plan.nameAr,
          nameEn: plan.nameEn,
          taglineFr: plan.taglineFr,
          descriptionFr: plan.descriptionFr,
          priceMonthlyTnd: plan.priceMonthlyTnd,
          priceAnnualTnd: plan.priceAnnualTnd,
          priceMonthlyEur: plan.priceMonthlyEur,
          priceAnnualEur: plan.priceAnnualEur,
          trialDays: plan.trialDays,
          maxChildren: plan.maxChildren,
          aiDailyQuota: plan.aiDailyQuota,
          aiMonthlyTokenBudget: plan.aiMonthlyTokenBudget,
          featuresJson: plan.featuresJson,
          accessRulesJson: plan.accessRulesJson,
          isHighlighted: plan.isHighlighted,
          active: true,
          orderIndex: plan.orderIndex,
        })
        .onConflictDoNothing({ target: commercialPlans.code });
    }
    _commercialSeeded = true;
  } catch (error) {
    console.error('Commercial plans seed error:', error);
  }
}

export async function ensureBlogPostsSeeded(): Promise<void> {
  if (_blogSeeded) return;
  try {
    for (const post of INITIAL_BLOG_ARTICLES) {
      await db
        .insert(blogPosts)
        .values({
          slug: post.slug,
          locale: post.locale,
          category: post.category,
          title: post.title,
          excerpt: post.excerpt,
          contentMarkdown: post.contentMarkdown,
          authorLabel: post.authorLabel,
          readingMinutes: post.readingMinutes,
          published: true,
        })
        .onConflictDoNothing({ target: blogPosts.slug });
    }
    _blogSeeded = true;
  } catch (error) {
    console.error('Blog seed error:', error);
  }
}

export async function listCommercialPlans(includeInactive = false): Promise<CommercialPlanView[]> {
  await ensureCommercialPlansSeeded();
  const rows = includeInactive
    ? await db.select().from(commercialPlans).orderBy(commercialPlans.orderIndex)
    : await db
        .select()
        .from(commercialPlans)
        .where(eq(commercialPlans.active, true))
        .orderBy(commercialPlans.orderIndex);
  return rows.map(serializePlan);
}

export async function upsertCommercialPlanAdmin(
  actorUserId: number,
  payload: {
    code: string;
    nameFr?: string;
    taglineFr?: string;
    descriptionFr?: string;
    priceMonthlyTnd: number;
    priceAnnualTnd: number;
    priceMonthlyEur: number;
    priceAnnualEur: number;
    trialDays: number;
    maxChildren: number;
    aiDailyQuota: number;
    aiMonthlyTokenBudget: number;
    featuresJson?: string[];
    accessRulesJson?: CommercialAccessRules;
    active?: boolean;
  },
): Promise<CommercialPlanView> {
  await ensureCommercialPlansSeeded();
  const [existing] = await db
    .select()
    .from(commercialPlans)
    .where(eq(commercialPlans.code, payload.code))
    .limit(1);

  if (!existing) {
    throw new Error('Offre introuvable.');
  }

  const safeInt = (val: number, min: number, max: number) =>
    Math.min(max, Math.max(min, Math.round(Number.isFinite(val) ? val : min)));

  const [updated] = await db
    .update(commercialPlans)
    .set({
      nameFr: payload.nameFr?.trim() ? payload.nameFr.trim().slice(0, 80) : existing.nameFr,
      taglineFr:
        typeof payload.taglineFr === 'string'
          ? payload.taglineFr.trim().slice(0, 140)
          : existing.taglineFr,
      descriptionFr:
        typeof payload.descriptionFr === 'string'
          ? payload.descriptionFr.trim().slice(0, 400)
          : existing.descriptionFr,
      priceMonthlyTnd: safeInt(payload.priceMonthlyTnd, 0, 5000),
      priceAnnualTnd: safeInt(payload.priceAnnualTnd, 0, 50000),
      priceMonthlyEur: safeInt(payload.priceMonthlyEur, 0, 2000),
      priceAnnualEur: safeInt(payload.priceAnnualEur, 0, 20000),
      trialDays: safeInt(payload.trialDays, 0, 60),
      maxChildren: safeInt(payload.maxChildren, 1, 20),
      aiDailyQuota: safeInt(payload.aiDailyQuota, 1, 1000),
      aiMonthlyTokenBudget: safeInt(payload.aiMonthlyTokenBudget, 5000, 10000000),
      featuresJson: Array.isArray(payload.featuresJson)
        ? payload.featuresJson
            .filter((f): f is string => typeof f === 'string' && f.trim().length > 0)
            .slice(0, 12)
        : existing.featuresJson,
      accessRulesJson: payload.accessRulesJson
        ? {
            fullCourses: Boolean(payload.accessRulesJson.fullCourses),
            unlimitedExercises: Boolean(payload.accessRulesJson.unlimitedExercises),
            personalizedPaths: Boolean(payload.accessRulesJson.personalizedPaths),
            parentReports: Boolean(payload.accessRulesJson.parentReports),
            examPrep: Boolean(payload.accessRulesJson.examPrep),
            aiGenerator: Boolean(payload.accessRulesJson.aiGenerator),
          }
        : existing.accessRulesJson,
      active: typeof payload.active === 'boolean' ? payload.active : existing.active,
      updatedAt: new Date(),
    })
    .where(eq(commercialPlans.id, existing.id))
    .returning();

  await db.insert(auditLogs).values({
    actorUserId,
    action: 'COMMERCIAL_PLAN_UPDATED',
    targetType: 'commercial_plans',
    targetId: updated.code,
    details: `Offre ${updated.nameFr} mise à jour (${updated.priceMonthlyTnd} DT/mois, ${updated.aiDailyQuota} req IA/j, ${updated.maxChildren} enfants).`,
  });

  return serializePlan(updated);
}

// Deterministic rough token & cost estimator (micro-USD integers: $1 = 1_000_000 micro-USD)
export function estimateAiCostMicroUsd(inputTokens: number, outputTokens: number): number {
  // Conservative reference estimate ($0.30 / 1M input, $2.50 / 1M output)
  const inCost = inputTokens * 0.3;
  const outCost = outputTokens * 2.5;
  return Math.max(1, Math.round(inCost + outCost));
}

export async function logAiUsage(payload: {
  userId?: number | null;
  endpoint: 'tutor' | 'campus_ai' | 'resource_gen' | 'campus_exam_ai' | 'command_center';
  modelName?: string;
  inputLengthChars: number;
  outputLengthChars: number;
  cycle?: 'kids' | 'campus' | 'other';
}): Promise<void> {
  try {
    const inputTokensEst = Math.max(1, Math.ceil(payload.inputLengthChars / 4));
    const outputTokensEst = Math.max(1, Math.ceil(payload.outputLengthChars / 4));
    const estimatedCostMicroUsd = estimateAiCostMicroUsd(inputTokensEst, outputTokensEst);

    await db.insert(aiUsageLogs).values({
      userId: payload.userId ?? null,
      endpoint: payload.endpoint,
      modelName: payload.modelName || 'gemini-4-hydrogen',
      inputTokensEst,
      outputTokensEst,
      estimatedCostMicroUsd,
      cycle: payload.cycle || 'other',
    });
  } catch (error) {
    console.error('AI usage log write error:', error);
  }
}

export async function getUserBillingOverview(userId: number): Promise<BillingOverviewPayload> {
  await ensureCommercialPlansSeeded();
  const plans = await listCommercialPlans(true);

  const [sub] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .orderBy(desc(subscriptions.updatedAt), desc(subscriptions.startedAt))
    .limit(1);

  const normalizePlanCode = (code?: string) => {
    if (!code || code === 'free') return 'decouverte';
    if (code === 'family') return 'famille';
    if (code === 'student') return 'premium';
    return code;
  };

  const activePlan =
    plans.find((p) => p.code === normalizePlanCode(sub?.planCode)) ||
    plans.find((p) => p.code === 'decouverte') ||
    null;

  const userPayments = await db
    .select()
    .from(payments)
    .where(eq(payments.userId, userId))
    .orderBy(desc(payments.createdAt))
    .limit(20);

  const userInvoices = await db
    .select()
    .from(billingInvoices)
    .where(eq(billingInvoices.userId, userId))
    .orderBy(desc(billingInvoices.issuedAt))
    .limit(20);

  const userNotifications = await db
    .select()
    .from(renewalNotifications)
    .where(eq(renewalNotifications.userId, userId))
    .orderBy(desc(renewalNotifications.createdAt))
    .limit(15);

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const startOfMonth = new Date();
  startOfMonth.setUTCDate(1);
  startOfMonth.setUTCHours(0, 0, 0, 0);

  const [todayStats] = await db
    .select({
      calls: sql<number>`count(*)::int`,
    })
    .from(aiUsageLogs)
    .where(and(eq(aiUsageLogs.userId, userId), gte(aiUsageLogs.createdAt, startOfDay)));

  const [monthStats] = await db
    .select({
      tokens: sql<number>`coalesce(sum(${aiUsageLogs.inputTokensEst} + ${aiUsageLogs.outputTokensEst}), 0)::int`,
    })
    .from(aiUsageLogs)
    .where(and(eq(aiUsageLogs.userId, userId), gte(aiUsageLogs.createdAt, startOfMonth)));

  const providers = listPaymentProviderStatuses();

  return {
    activeSubscription: sub
      ? {
          id: sub.id,
          planCode: sub.planCode,
          status: sub.status,
          currency: sub.currency === 'EUR' ? 'EUR' : 'TND',
          priceMonthly: sub.priceMonthly,
          billingCycle: sub.billingCycle === 'annual' ? 'annual' : 'monthly',
          trialEndsAt: sub.trialEndsAt ? sub.trialEndsAt.toISOString() : null,
          currentPeriodEnd: sub.currentPeriodEnd ? sub.currentPeriodEnd.toISOString() : null,
          cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
          canceledAt: sub.canceledAt ? sub.canceledAt.toISOString() : null,
          providerCode: sub.providerCode,
          maxChildren: sub.maxChildren,
          startedAt: sub.startedAt.toISOString(),
        }
      : null,
    activePlan,
    aiUsageToday: Number(todayStats?.calls ?? 0),
    aiUsageMonthTokens: Number(monthStats?.tokens ?? 0),
    payments: userPayments.map((p) => ({
      id: p.id,
      subscriptionId: p.subscriptionId,
      amount: p.amount,
      currency: p.currency,
      status: p.status,
      invoiceRef: p.invoiceRef,
      description: p.description,
      providerCode: p.providerCode,
      invoicePeriodLabel: p.invoicePeriodLabel,
      paymentMethodLabel: p.paymentMethodLabel,
      createdAt: p.createdAt.toISOString(),
    })),
    invoices: userInvoices.map((inv) => ({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      userId: inv.userId,
      subscriptionId: inv.subscriptionId,
      planCode: inv.planCode,
      billingCycle: inv.billingCycle === 'annual' ? 'annual' : 'monthly',
      amount: inv.amount,
      currency: inv.currency,
      status: inv.status,
      providerCode: inv.providerCode,
      notes: inv.notes,
      issuedAt: inv.issuedAt.toISOString(),
      dueDate: inv.dueDate ? inv.dueDate.toISOString() : null,
    })),
    notifications: userNotifications.map((n) => ({
      id: n.id,
      subscriptionId: n.subscriptionId,
      notificationType: n.notificationType,
      message: n.message,
      isRead: n.isRead,
      createdAt: n.createdAt.toISOString(),
    })),
    providers,
    paymentsEnabled: countConfiguredLiveProviders() > 0,
  };
}

export async function createSubscriptionCheckoutIntent(
  userId: number,
  userEmail: string,
  payload: {
    planCode: string;
    billingCycle: BillingCycle;
    currency: 'TND' | 'EUR';
    providerCode: PaymentProviderCode;
    startTrial?: boolean;
  },
) {
  await ensureCommercialPlansSeeded();
  const [plan] = await db
    .select()
    .from(commercialPlans)
    .where(eq(commercialPlans.code, payload.planCode))
    .limit(1);

  if (!plan || !plan.active) {
    throw new Error('Offre sélectionnée introuvable ou inactive.');
  }

  const now = new Date();
  const isFree = plan.code === 'decouverte' || (plan.priceMonthlyTnd === 0 && plan.priceMonthlyEur === 0);
  const amount =
    payload.currency === 'EUR'
      ? payload.billingCycle === 'annual'
        ? plan.priceAnnualEur
        : plan.priceMonthlyEur
      : payload.billingCycle === 'annual'
        ? plan.priceAnnualTnd
        : plan.priceMonthlyTnd;
  const priceMonthlyRef =
    payload.currency === 'EUR'
      ? payload.billingCycle === 'annual'
        ? Math.round(plan.priceAnnualEur / 12)
        : plan.priceMonthlyEur
      : payload.billingCycle === 'annual'
        ? Math.round(plan.priceAnnualTnd / 12)
        : plan.priceMonthlyTnd;

  const periodDays = payload.billingCycle === 'annual' ? 365 : 30;
  const currentPeriodEnd = new Date(now.getTime() + periodDays * 24 * 60 * 60 * 1000);
  const canTrial = !isFree && Boolean(payload.startTrial) && plan.trialDays > 0;
  const trialEndsAt = canTrial
    ? new Date(now.getTime() + plan.trialDays * 24 * 60 * 60 * 1000)
    : null;

  const invoiceNumber = `FAC-${now.getUTCFullYear()}-${String(now.getTime()).slice(-6)}`;
  const periodLabel = payload.billingCycle === 'annual' ? 'Annuel (12 mois)' : 'Mensuel (1 mois)';

  // Free plan activates cleanly with zero payment needed
  if (isFree) {
    const [sub] = await db
      .insert(subscriptions)
      .values({
        userId,
        planCode: plan.code,
        status: 'active',
        currency: payload.currency,
        priceMonthly: 0,
        billingCycle: payload.billingCycle,
        trialEndsAt: null,
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
        providerCode: 'none',
        maxChildren: plan.maxChildren,
        startedAt: now,
        updatedAt: now,
      })
      .returning();

    await db.insert(renewalNotifications).values({
      userId,
      subscriptionId: sub.id,
      notificationType: 'plan_activated',
      message: `Votre offre ${plan.nameFr} est active (gratuite, sans engagement).`,
    });

    await db.insert(auditLogs).values({
      actorUserId: userId,
      action: 'SUBSCRIPTION_FREE_ACTIVATED',
      targetType: 'subscriptions',
      targetId: String(sub.id),
      details: `Passage à l’offre gratuite ${plan.code}`,
    });

    return {
      status: 'activated_free' as const,
      paymentSimulated: false as const,
      invoiceNumber: null,
      message: `L’offre gratuite ${plan.nameFr} est désormais active sur votre compte.`,
      billing: await getUserBillingOverview(userId),
    };
  }

  // Paid plan: ALWAYS go through modular provider boundary; NEVER simulate payment success
  const adapter = getPaymentProviderAdapter(payload.providerCode);
  const providerCode = adapter ? adapter.code : 'konnect';
  const resolvedAdapter = adapter || getPaymentProviderAdapter('konnect')!;

  const appUrl = process.env['APP_URL'] && !process.env['APP_URL'].startsWith('MY_')
    ? process.env['APP_URL']
    : 'http://localhost:3000';

  const checkoutResult = await resolvedAdapter.createCheckoutSession({
    userId,
    userEmail,
    planCode: plan.code,
    planName: plan.nameFr,
    billingCycle: payload.billingCycle,
    amount,
    currency: payload.currency,
    invoiceNumber,
    successUrl: `${appUrl}/?billing=success&ref=${invoiceNumber}`,
    cancelUrl: `${appUrl}/?billing=canceled&ref=${invoiceNumber}`,
  });

  // Record subscription intent honestly as pending_provider (NOT paid active!)
  const [sub] = await db
    .insert(subscriptions)
    .values({
      userId,
      planCode: plan.code,
      status: 'pending_provider',
      currency: payload.currency,
      priceMonthly: priceMonthlyRef,
      billingCycle: payload.billingCycle,
      trialEndsAt,
      currentPeriodEnd,
      cancelAtPeriodEnd: false,
      providerCode,
      maxChildren: plan.maxChildren,
      startedAt: now,
      updatedAt: now,
    })
    .returning();

  await db.insert(billingInvoices).values({
    invoiceNumber,
    userId,
    subscriptionId: sub.id,
    planCode: plan.code,
    billingCycle: payload.billingCycle,
    amount,
    currency: payload.currency,
    status: 'pending_provider',
    providerCode,
    notes: canTrial
      ? `Demande d’essai (${plan.trialDays} j) + ${periodLabel} — paiement non simulé en attente d’activation ${resolvedAdapter.name}.`
      : `Facture pro-forma ${periodLabel} — paiement non simulé en attente d’activation ${resolvedAdapter.name}.`,
    dueDate: trialEndsAt || currentPeriodEnd,
  });

  await db.insert(payments).values({
    subscriptionId: sub.id,
    userId,
    amount,
    currency: payload.currency,
    status: 'en_attente_prestataire',
    invoiceRef: invoiceNumber,
    description: `Intention ${plan.nameFr} (${periodLabel}) via ${resolvedAdapter.name} — aucun paiement simulé`,
    providerCode,
    invoicePeriodLabel: periodLabel,
    paymentMethodLabel: `${resolvedAdapter.name} (redirection hébergée)`,
  });

  await db.insert(renewalNotifications).values({
    userId,
    subscriptionId: sub.id,
    notificationType: canTrial ? 'trial_ending' : 'provider_pending',
    message: canTrial
      ? `Votre demande pour ${plan.nameFr} inclut une période d’essai indicative de ${plan.trialDays} jours. Elle sera activée dès connexion de ${resolvedAdapter.name}.`
      : `Référence ${invoiceNumber} créée pour ${plan.nameFr} (${amount} ${payload.currency} / ${payload.billingCycle === 'annual' ? 'an' : 'mois'}). En attente d’activation du prestataire ${resolvedAdapter.name}.`,
  });

  await db.insert(auditLogs).values({
    actorUserId: userId,
    action: 'SUBSCRIPTION_CHECKOUT_INTENT',
    targetType: 'billing_invoices',
    targetId: invoiceNumber,
    details: `Demande ${plan.code} (${amount} ${payload.currency}, ${payload.billingCycle}) via ${providerCode} — statut pending_provider`,
  });

  return {
    status: checkoutResult.status,
    providerCode,
    paymentSimulated: false as const,
    cardDataStored: false as const,
    invoiceNumber,
    message: checkoutResult.message,
    billing: await getUserBillingOverview(userId),
  };
}

export async function cancelUserSubscription(userId: number, immediate = false) {
  const [sub] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .orderBy(desc(subscriptions.updatedAt), desc(subscriptions.startedAt))
    .limit(1);

  if (!sub) {
    throw new Error('Aucun abonnement trouvé pour ce compte.');
  }

  const now = new Date();
  await db
    .update(subscriptions)
    .set({
      status: immediate ? 'canceled' : sub.status,
      cancelAtPeriodEnd: !immediate,
      canceledAt: now,
      updatedAt: now,
    })
    .where(eq(subscriptions.id, sub.id));

  await db.insert(renewalNotifications).values({
    userId,
    subscriptionId: sub.id,
    notificationType: 'canceled',
    message: immediate
      ? 'Votre abonnement a été annulé immédiatement. Vous conservez l’accès découverte.'
      : 'La demande de non-renouvellement a été enregistrée pour la fin de la période en cours.',
  });

  await db.insert(auditLogs).values({
    actorUserId: userId,
    action: 'SUBSCRIPTION_CANCELED',
    targetType: 'subscriptions',
    targetId: String(sub.id),
    details: immediate ? 'Annulation immédiate demandée' : 'Arrêt du renouvellement programmé',
  });

  return getUserBillingOverview(userId);
}

export async function markNotificationRead(userId: number, notificationId: number) {
  await db
    .update(renewalNotifications)
    .set({ isRead: true })
    .where(
      and(eq(renewalNotifications.id, notificationId), eq(renewalNotifications.userId, userId)),
    );
  return getUserBillingOverview(userId);
}

export async function getAdminCommercialOverview(): Promise<AdminCommercialOverviewPayload> {
  await ensureCommercialPlansSeeded();
  const plans = await listCommercialPlans(true);
  const providers = listPaymentProviderStatuses();

  const allUsers = await db.select().from(users);
  const allSubs = await db
    .select()
    .from(subscriptions)
    .orderBy(desc(subscriptions.updatedAt), desc(subscriptions.startedAt));

  // Keep latest subscription per user for accurate counts
  const latestSubByUser = new Map<number, (typeof allSubs)[number]>();
  for (const s of allSubs) {
    if (!latestSubByUser.has(s.userId)) {
      latestSubByUser.set(s.userId, s);
    }
  }

  let activeSubscriptions = 0;
  let trialSubscriptions = 0;
  let pendingProviderSubscriptions = 0;
  let canceledSubscriptions = 0;
  let paidSubscribersCount = 0;
  let configuredTargetMrrTnd = 0;

  for (const s of latestSubByUser.values()) {
    const isFree = s.planCode === 'decouverte' || s.planCode === 'free';
    if (s.status === 'canceled') canceledSubscriptions++;
    if (s.status === 'pending_provider') pendingProviderSubscriptions++;
    if (s.status === 'trialing') trialSubscriptions++;
    if (s.status === 'active' && !isFree) {
      activeSubscriptions++;
      paidSubscribersCount++;
    }
    if (!isFree && s.status !== 'canceled') {
      const mrr = s.currency === 'EUR' ? Math.round(s.priceMonthly * 3.35) : s.priceMonthly;
      configuredTargetMrrTnd += mrr;
    }
  }

  const verifiedPaidRows = await db
    .select()
    .from(payments)
    .where(eq(payments.status, 'paid_verified'));

  let realCollectedRevenueTnd = 0;
  let realCollectedRevenueEur = 0;
  for (const p of verifiedPaidRows) {
    if (p.currency === 'EUR') realCollectedRevenueEur += p.amount;
    else realCollectedRevenueTnd += p.amount;
  }

  const kidsUsersCount = allUsers.filter((u) => u.preferredCycle === 'primaire').length;
  const campusUsersCount = allUsers.filter(
    (u) => u.preferredCycle === 'college' || u.preferredCycle === 'lycee',
  ).length;
  const otherUsersCount = Math.max(0, allUsers.length - kidsUsersCount - campusUsersCount);

  const totalUsers = allUsers.length;
  const totalInterestedOrPaid = paidSubscribersCount + pendingProviderSubscriptions + trialSubscriptions;
  const conversionRatePercent =
    totalUsers > 0 ? Math.round((paidSubscribersCount / totalUsers) * 1000) / 10 : 0;
  const churnBase = paidSubscribersCount + canceledSubscriptions;
  const churnRatePercent =
    churnBase > 0 ? Math.round((canceledSubscriptions / churnBase) * 1000) / 10 : 0;

  const [aiTotals] = await db
    .select({
      calls: sql<number>`count(*)::int`,
      tokens: sql<number>`coalesce(sum(${aiUsageLogs.inputTokensEst} + ${aiUsageLogs.outputTokensEst}), 0)::int`,
      costMicro: sql<number>`coalesce(sum(${aiUsageLogs.estimatedCostMicroUsd}), 0)::bigint`,
    })
    .from(aiUsageLogs);

  const byEndpoint = await db
    .select({
      endpoint: aiUsageLogs.endpoint,
      calls: sql<number>`count(*)::int`,
      tokens: sql<number>`coalesce(sum(${aiUsageLogs.inputTokensEst} + ${aiUsageLogs.outputTokensEst}), 0)::int`,
      costMicro: sql<number>`coalesce(sum(${aiUsageLogs.estimatedCostMicroUsd}), 0)::bigint`,
    })
    .from(aiUsageLogs)
    .groupBy(aiUsageLogs.endpoint);

  const byCycle = await db
    .select({
      cycle: aiUsageLogs.cycle,
      calls: sql<number>`count(*)::int`,
      costMicro: sql<number>`coalesce(sum(${aiUsageLogs.estimatedCostMicroUsd}), 0)::bigint`,
    })
    .from(aiUsageLogs)
    .groupBy(aiUsageLogs.cycle);

  const recentInvRows = await db
    .select({
      inv: billingInvoices,
      email: users.email,
    })
    .from(billingInvoices)
    .innerJoin(users, eq(billingInvoices.userId, users.id))
    .orderBy(desc(billingInvoices.issuedAt))
    .limit(20);

  return {
    kpis: {
      totalUsers,
      totalSubscribers: totalInterestedOrPaid,
      activeSubscriptions,
      trialSubscriptions,
      pendingProviderSubscriptions,
      canceledSubscriptions,
      kidsUsersCount,
      campusUsersCount,
      otherUsersCount,
      realCollectedRevenueTnd,
      realCollectedRevenueEur,
      configuredTargetMrrTnd,
      configuredTargetArrTnd: configuredTargetMrrTnd * 12,
      conversionRatePercent,
      churnRatePercent,
      totalAiCalls: Number(aiTotals?.calls ?? 0),
      totalAiTokensEst: Number(aiTotals?.tokens ?? 0),
      estimatedAiCostUsd: Number(aiTotals?.costMicro ?? 0) / 1_000_000,
    },
    aiBreakdownByEndpoint: byEndpoint.map((row) => ({
      endpoint: row.endpoint,
      calls: Number(row.calls ?? 0),
      tokensEst: Number(row.tokens ?? 0),
      costUsd: Number(row.costMicro ?? 0) / 1_000_000,
    })),
    aiBreakdownByCycle: byCycle.map((row) => ({
      cycle: row.cycle,
      calls: Number(row.calls ?? 0),
      costUsd: Number(row.costMicro ?? 0) / 1_000_000,
    })),
    plans,
    providers,
    recentInvoices: recentInvRows.map(({ inv, email }) => ({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      userId: inv.userId,
      subscriptionId: inv.subscriptionId,
      planCode: inv.planCode,
      billingCycle: inv.billingCycle === 'annual' ? 'annual' : 'monthly',
      amount: inv.amount,
      currency: inv.currency,
      status: inv.status,
      providerCode: inv.providerCode,
      notes: inv.notes,
      issuedAt: inv.issuedAt.toISOString(),
      dueDate: inv.dueDate ? inv.dueDate.toISOString() : null,
      userEmail: email,
    })),
    revenueNotice:
      'Le chiffre d’affaires réellement encaissé reste à 0 tant qu’aucun prestataire de paiement réel n’a confirmé de transaction (aucun paiement simulé). Le MRR/ARR cible reflète les intentions d’abonnement valorisées.',
  };
}

export async function listUsersAdmin(): Promise<AdminUserRow[]> {
  const allUsers = await db.select().from(users).orderBy(desc(users.createdAt)).limit(100);
  const allSubs = await db
    .select()
    .from(subscriptions)
    .orderBy(desc(subscriptions.updatedAt), desc(subscriptions.startedAt));

  const latestSubMap = new Map<number, (typeof allSubs)[number]>();
  for (const s of allSubs) {
    if (!latestSubMap.has(s.userId)) {
      latestSubMap.set(s.userId, s);
    }
  }

  return allUsers.map((u) => {
    const sub = latestSubMap.get(u.id);
    return {
      id: u.id,
      uid: u.uid,
      email: u.email,
      displayName: u.displayName,
      role: u.role as UserRole,
      preferredCycle: u.preferredCycle,
      parentalConsentVerified: u.parentalConsentVerified,
      createdAt: u.createdAt.toISOString(),
      activePlanCode: sub?.planCode ?? 'decouverte',
      subscriptionStatus: sub?.status ?? 'active',
    };
  });
}

export async function updateUserRoleAdmin(
  actorUserId: number,
  targetUserId: number,
  nextRole: UserRole,
) {
  const allowed: UserRole[] = ['student', 'parent', 'teacher', 'content_manager', 'admin'];
  if (!allowed.includes(nextRole)) {
    throw new Error('Rôle utilisateur invalide.');
  }

  const [updated] = await db
    .update(users)
    .set({ role: nextRole, updatedAt: new Date() })
    .where(eq(users.id, targetUserId))
    .returning();

  if (!updated) {
    throw new Error('Utilisateur introuvable.');
  }

  await db.insert(auditLogs).values({
    actorUserId,
    action: 'ADMIN_ROLE_CHANGED',
    targetType: 'users',
    targetId: String(targetUserId),
    details: `Rôle modifié vers ${nextRole} pour ${updated.email}`,
  });

  return listUsersAdmin();
}

export async function exportUserDataBundle(userId: number) {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) throw new Error('Compte introuvable.');

  const [
    sp,
    progressRows,
    assessmentRows,
    resourceRows,
    subRows,
    paymentRows,
    invoiceRows,
    childRows,
    consentRows,
    gamificationRows,
    tutorProfileRows,
    campusPrefRows,
    campusExamRows,
    campusOrientationRows,
    accessLogRows,
  ] = await Promise.all([
    db.select().from(studentProfiles).where(eq(studentProfiles.userId, userId)),
    db.select().from(learningProgress).where(eq(learningProgress.studentUserId, userId)),
    db.select().from(assessments).where(eq(assessments.studentUserId, userId)),
    db.select().from(learningResources).where(eq(learningResources.ownerUserId, userId)),
    db.select().from(subscriptions).where(eq(subscriptions.userId, userId)),
    db.select().from(payments).where(eq(payments.userId, userId)),
    db.select().from(billingInvoices).where(eq(billingInvoices.userId, userId)),
    db.select().from(parentChildren).where(eq(parentChildren.parentUserId, userId)),
    db.select().from(parentalConsents).where(eq(parentalConsents.parentUserId, userId)),
    db.select().from(studentGamificationProfiles).where(eq(studentGamificationProfiles.userId, userId)),
    db.select().from(tutorAdaptiveProfiles).where(eq(tutorAdaptiveProfiles.userId, userId)),
    db.select().from(campusPreferences).where(eq(campusPreferences.userId, userId)),
    db.select().from(campusExamAttempts).where(eq(campusExamAttempts.userId, userId)),
    db.select().from(campusOrientationProfiles).where(eq(campusOrientationProfiles.userId, userId)),
    db.select().from(sensitiveAccessLogs).where(eq(sensitiveAccessLogs.actorUserId, userId)),
  ]);

  await db.insert(auditLogs).values({
    actorUserId: userId,
    action: 'DATA_EXPORT_JSON',
    targetType: 'users',
    targetId: String(userId),
    details: 'Export portable des données personnelles (Loi tunisienne 2004-63 & RGPD).',
  });

  return {
    exportedAt: new Date().toISOString(),
    legalBasis: 'Droit d’accès et de portabilité (Tunisie Loi n° 2004-63 / principes RGPD)',
    account: {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      preferredCycle: user.preferredCycle,
      parentalConsentVerified: user.parentalConsentVerified,
      createdAt: user.createdAt,
    },
    studentProfile: sp[0] ?? null,
    learningProgress: progressRows,
    assessments: assessmentRows,
    savedResources: resourceRows,
    subscriptions: subRows,
    payments: paymentRows,
    invoices: invoiceRows,
    linkedChildren: childRows,
    parentalConsents: consentRows,
    gamification: gamificationRows[0] ?? null,
    tutorAdaptiveSummary: tutorProfileRows[0] ?? null,
    campusPreferences: campusPrefRows[0] ?? null,
    campusExamAttempts: campusExamRows,
    campusOrientation: campusOrientationRows[0] ?? null,
    sensitiveAccessLogs: accessLogRows,
  };
}

export async function getSystemMonitoringSnapshot(aiConfigured: boolean): Promise<SystemMonitoringSnapshot> {
  const start = Date.now();
  let databaseConnected = false;
  let databaseLatencyMs = 0;

  try {
    await db.execute(sql`SELECT 1`);
    databaseConnected = true;
    databaseLatencyMs = Date.now() - start;
  } catch {
    databaseConnected = false;
    databaseLatencyMs = Date.now() - start;
  }

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  let totalAiCostUsd30d = 0;
  try {
    const [ai30] = await db
      .select({
        costMicro: sql<number>`coalesce(sum(${aiUsageLogs.estimatedCostMicroUsd}), 0)::bigint`,
      })
      .from(aiUsageLogs)
      .where(gte(aiUsageLogs.createdAt, thirtyDaysAgo));
    totalAiCostUsd30d = Number(ai30?.costMicro ?? 0) / 1_000_000;
  } catch {
    totalAiCostUsd30d = 0;
  }

  const mem = process.memoryUsage();
  const paymentsLiveCount = countConfiguredLiveProviders();
  const recommendations: string[] = [];
  if (!aiConfigured) {
    recommendations.push('Configurer la variable serveur GEMINI_API_KEY pour activer le tuteur IA.');
  }
  if (paymentsLiveCount === 0) {
    recommendations.push(
      'Configurer au moins un prestataire de paiement (Konnect, Paymee, Flouci, ClickToPay ou Stripe) et valider les webhooks avant ouverture commerciale.',
    );
  }
  recommendations.push(
    'Planifier des sauvegardes automatisées Cloud SQL quotidiennes (PITR) et tester une restauration trimestrielle.',
  );
  recommendations.push(
    'Finaliser la déclaration INPDP (Tunisie), la revue juridique CGU/CGV et la vérification parentale renforcée.',
  );

  return {
    status: databaseConnected ? 'healthy' : 'degraded',
    checkedAt: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    databaseConnected,
    databaseLatencyMs,
    memoryRssMb: Math.round(mem.rss / (1024 * 1024)),
    memoryHeapUsedMb: Math.round(mem.heapUsed / (1024 * 1024)),
    aiConfigured,
    paymentsLiveCount,
    backupExportReady: process.env['BACKUP_EXPORT_ENABLED'] !== 'false',
    totalAiCostUsd30d,
    recommendations,
  };
}

export async function listBlogPosts(locale?: string): Promise<BlogPostView[]> {
  await ensureBlogPostsSeeded();
  const rows =
    locale && ['fr', 'en', 'ar'].includes(locale)
      ? await db
          .select()
          .from(blogPosts)
          .where(and(eq(blogPosts.published, true), eq(blogPosts.locale, locale)))
          .orderBy(desc(blogPosts.publishedAt))
      : await db
          .select()
          .from(blogPosts)
          .where(eq(blogPosts.published, true))
          .orderBy(desc(blogPosts.publishedAt));

  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    locale: (p.locale === 'en' || p.locale === 'ar' ? p.locale : 'fr') as 'fr' | 'en' | 'ar',
    category: p.category,
    title: p.title,
    excerpt: p.excerpt,
    contentMarkdown: p.contentMarkdown,
    authorLabel: p.authorLabel,
    readingMinutes: p.readingMinutes,
    published: p.published,
    publishedAt: p.publishedAt.toISOString(),
  }));
}
