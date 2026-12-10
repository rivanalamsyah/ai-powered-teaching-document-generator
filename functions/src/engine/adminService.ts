import { HttpsError } from 'firebase-functions/v2/https';
import { z } from 'zod';
import {
  GENERATOR_MODULE_IDS,
  type AdminAuditLog,
  type AIConfiguration,
  type DocumentTemplate,
  type EducationLevelItem,
  type ErrorLogRecord,
  type GenerationHistoryEntry,
  type PromptTemplateRecord,
  type SubjectItem,
  type SystemSettings,
  type UsageStatistics,
  type UserPlan,
  type UserRecord,
  type UserRole,
} from '@edudoc/shared';
import { adminAuth, adminDb } from '../config/firebase.js';
import type { AuthenticatedContext } from '../middleware/security.js';

export async function recordAdminAuditLog(params: {
  admin: AuthenticatedContext;
  action: string;
  targetType: AdminAuditLog['targetType'];
  targetId: string;
  reason?: string;
  changes: Record<string, unknown>;
}): Promise<void> {
  const now = new Date().toISOString();
  await adminDb.collection('adminAuditLogs').add({
    ownerId: 'system',
    createdBy: params.admin.uid,
    adminUid: params.admin.uid,
    adminEmail: params.admin.email,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    reason: params.reason ?? '',
    changes: params.changes,
    status: 'recorded',
    createdAt: now,
    updatedAt: now,
    metadata: {},
  });
}

export async function recordBackendErrorLog(params: {
  service: string;
  operation: string;
  severity?: ErrorLogRecord['severity'];
  message: string;
  stackPreview?: string;
  actorUid?: string;
}): Promise<void> {
  try {
    const now = new Date().toISOString();
    await adminDb.collection('errorLogs').add({
      ownerId: 'system',
      createdBy: params.actorUid ?? 'system',
      service: params.service,
      operation: params.operation,
      severity: params.severity ?? 'error',
      message: params.message.slice(0, 1000),
      stackPreview: params.stackPreview?.slice(0, 1500) ?? '',
      actorUid: params.actorUid ?? '',
      status: 'open',
      createdAt: now,
      updatedAt: now,
      metadata: {},
    });
  } catch {
    // Avoid cascading error if logging itself fails
  }
}

export async function adminGetDashboardAnalytics(admin: AuthenticatedContext) {
  // Strictly reads ONLY aggregated stats & metadata — NEVER reads private user documents!
  const [usersSnap, statsSnap, historySnap, errorSnap, auditSnap] = await Promise.all([
    adminDb.collection('users').limit(500).get(),
    adminDb.collection('usageStatistics').where('period', '==', 'all-time').limit(500).get(),
    adminDb.collection('generationHistory').orderBy('createdAt', 'desc').limit(100).get(),
    adminDb.collection('errorLogs').orderBy('createdAt', 'desc').limit(50).get(),
    adminDb.collection('adminAuditLogs').orderBy('createdAt', 'desc').limit(50).get(),
  ]);

  const users = usersSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserRecord, 'id'>) }));
  const stats = statsSnap.docs.map((d) => d.data() as UsageStatistics);
  const recentHistory = historySnap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<GenerationHistoryEntry, 'id'>),
  }));
  const errorLogs = errorSnap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<ErrorLogRecord, 'id'>),
  }));
  const auditLogs = auditSnap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<AdminAuditLog, 'id'>),
  }));

  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.status === 'active').length;
  const suspendedUsers = users.filter((u) => u.status === 'suspended').length;
  const adminCount = users.filter((u) => u.role === 'admin').length;

  let totalDocuments = 0;
  let totalAiGenerations = 0;
  let totalTokensUsed = 0;
  let totalExports = 0;
  const docsByCategory: Record<string, number> = {};

  for (const st of stats) {
    totalDocuments += st.totalDocuments || 0;
    totalAiGenerations += st.aiGenerationsCount || 0;
    totalTokensUsed += st.aiTokensUsed || 0;
    totalExports += st.exportsCount || 0;
    for (const [cat, count] of Object.entries(st.documentsByCategory || {})) {
      docsByCategory[cat] = (docsByCategory[cat] || 0) + (count || 0);
    }
  }

  const failedGenerations = recentHistory.filter((h) => h.status === 'failed').length;
  const avgDurationMs =
    recentHistory.length > 0
      ? Math.round(recentHistory.reduce((acc, h) => acc + (h.durationMs || 0), 0) / recentHistory.length)
      : 0;

  await recordAdminAuditLog({
    admin,
    action: 'VIEW_ADMIN_ANALYTICS',
    targetType: 'system_settings',
    targetId: 'dashboard',
    changes: { totalUsers, totalDocuments },
  });

  return {
    overview: {
      totalUsers,
      activeUsers,
      suspendedUsers,
      adminCount,
      totalDocuments,
      totalAiGenerations,
      totalTokensUsed,
      totalExports,
      failedGenerations,
      avgDurationMs,
    },
    docsByCategory,
    users,
    recentHistory: recentHistory.slice(0, 30),
    errorLogs,
    auditLogs,
  };
}

export async function adminUpdateUserAccount(params: {
  admin: AuthenticatedContext;
  targetUid: string;
  status?: 'active' | 'suspended';
  role?: UserRole;
  plan?: UserPlan;
  reason?: string;
}) {
  if (!params.targetUid) {
    throw new HttpsError('invalid-argument', 'Target UID wajib diisi.');
  }
  if (params.targetUid === params.admin.uid && params.status === 'suspended') {
    throw new HttpsError('failed-precondition', 'Admin tidak dapat menonaktifkan akunnya sendiri.');
  }
  if (params.targetUid === params.admin.uid && params.role === 'user') {
    throw new HttpsError('failed-precondition', 'Admin tidak dapat mencabut role admin miliknya sendiri.');
  }

  const now = new Date().toISOString();
  const patch: Record<string, unknown> = { updatedAt: now };

  if (params.status) {
    patch.status = params.status;
    try {
      await adminAuth.updateUser(params.targetUid, { disabled: params.status === 'suspended' });
    } catch {
      // User may not exist in Auth emulator
    }
  }

  if (params.role) {
    patch.role = params.role;
    try {
      await adminAuth.setCustomUserClaims(params.targetUid, { role: params.role });
    } catch {
      // Ignore if Auth emulator isn't running
    }
  }

  if (params.plan) {
    patch.plan = params.plan;
  }

  await adminDb.collection('users').doc(params.targetUid).set(patch, { merge: true });

  await recordAdminAuditLog({
    admin: params.admin,
    action: 'UPDATE_USER_ACCOUNT',
    targetType: 'user',
    targetId: params.targetUid,
    reason: params.reason,
    changes: patch,
  });

  return { updated: true, targetUid: params.targetUid };
}

export async function adminGetPlatformConfigs() {
  const [sysSnap, aiSnap, promptSnap, tplSnap, lvlSnap, subjSnap] = await Promise.all([
    adminDb.collection('systemSettings').doc('global').get(),
    adminDb.collection('aiConfigurations').get(),
    adminDb.collection('promptTemplates').get(),
    adminDb.collection('documentTemplates').where('isPublic', '==', true).limit(100).get(),
    adminDb.collection('educationLevels').orderBy('order', 'asc').get(),
    adminDb.collection('subjects').limit(100).get(),
  ]);

  return {
    systemSettings: sysSnap.exists ? (sysSnap.data() as SystemSettings) : null,
    aiConfigurations: aiSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AIConfiguration, 'id'>) })),
    promptTemplates: promptSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<PromptTemplateRecord, 'id'>),
    })),
    documentTemplates: tplSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<DocumentTemplate, 'id'>),
    })),
    educationLevels: lvlSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<EducationLevelItem, 'id'>),
    })),
    subjects: subjSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SubjectItem, 'id'>) })),
  };
}

const aiConfigInputSchema = z.object({
  configId: z.string().min(1),
  model: z.string().min(2),
  fallbackModel: z.string().min(2),
  temperature: z.number().min(0).max(2),
  maxOutputTokens: z.number().int().min(512).max(32768),
  topP: z.number().min(0.1).max(1),
  isActive: z.boolean().default(true),
});

export async function adminSaveAIConfig(admin: AuthenticatedContext, rawInput: unknown) {
  const parsed = aiConfigInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.message);
  }
  const { configId, ...data } = parsed.data;
  const now = new Date().toISOString();

  await adminDb.collection('aiConfigurations').doc(configId).set(
    {
      id: configId,
      ownerId: 'system',
      createdBy: admin.uid,
      provider: 'gemini',
      ...data,
      status: 'active',
      updatedAt: now,
      createdAt: now,
      metadata: {},
    },
    { merge: true },
  );

  await recordAdminAuditLog({
    admin,
    action: 'SAVE_AI_CONFIG',
    targetType: 'ai_config',
    targetId: configId,
    changes: data,
  });

  return { saved: true, configId };
}

const promptTemplateInputSchema = z.object({
  moduleType: z.enum(GENERATOR_MODULE_IDS),
  roleInstruction: z.string().min(5).max(1000),
  pedagogicalGuidelines: z.string().min(10).max(3000),
  isActive: z.boolean().default(true),
});

export async function adminSavePromptTemplate(admin: AuthenticatedContext, rawInput: unknown) {
  const parsed = promptTemplateInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.message);
  }
  const { moduleType, roleInstruction, pedagogicalGuidelines, isActive } = parsed.data;
  const now = new Date().toISOString();
  const docRef = adminDb.collection('promptTemplates').doc(moduleType);
  const existing = await docRef.get();
  const prevVersion = existing.exists ? Number(existing.data()?.version || 0) : 0;

  await docRef.set(
    {
      id: moduleType,
      ownerId: 'system',
      createdBy: admin.uid,
      moduleType,
      roleInstruction,
      pedagogicalGuidelines,
      version: prevVersion + 1,
      isActive,
      status: 'active',
      updatedAt: now,
      createdAt: existing.exists ? existing.data()?.createdAt || now : now,
      metadata: {},
    },
    { merge: true },
  );

  await recordAdminAuditLog({
    admin,
    action: 'SAVE_PROMPT_TEMPLATE',
    targetType: 'prompt_template',
    targetId: moduleType,
    changes: { version: prevVersion + 1, isActive },
  });

  return { saved: true, moduleType, version: prevVersion + 1 };
}

const systemSettingsInputSchema = z.object({
  maintenanceMode: z.boolean(),
  requestsPerMinute: z.number().int().min(1).max(200),
  requestsPerDay: z.number().int().min(10).max(10000),
  freeMonthlyGenerations: z.number().int().min(1).max(10000),
  proMonthlyGenerations: z.number().int().min(1).max(100000),
  institutionMonthlyGenerations: z.number().int().min(1).max(1000000),
});

export async function adminSaveSystemSettings(admin: AuthenticatedContext, rawInput: unknown) {
  const parsed = systemSettingsInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.message);
  }
  const v = parsed.data;
  const now = new Date().toISOString();

  const patch = {
    maintenanceMode: v.maintenanceMode,
    rateLimits: {
      requestsPerMinute: v.requestsPerMinute,
      requestsPerDay: v.requestsPerDay,
    },
    defaultQuotas: {
      free: { monthlyGenerations: v.freeMonthlyGenerations, maxReferences: 10, maxUploadSizeMb: 10 },
      pro: { monthlyGenerations: v.proMonthlyGenerations, maxReferences: 100, maxUploadSizeMb: 10 },
      institution: { monthlyGenerations: v.institutionMonthlyGenerations, maxReferences: 500, maxUploadSizeMb: 10 },
    },
    updatedAt: now,
  };

  await adminDb.collection('systemSettings').doc('global').set(
    {
      id: 'global',
      ownerId: 'system',
      status: 'active',
      createdAt: now,
      metadata: {},
      ...patch,
    },
    { merge: true },
  );

  await recordAdminAuditLog({
    admin,
    action: 'SAVE_SYSTEM_SETTINGS',
    targetType: 'system_settings',
    targetId: 'global',
    changes: patch,
  });

  return { saved: true };
}
