import { FieldValue } from 'firebase-admin/firestore';
import { HttpsError, type CallableRequest } from 'firebase-functions/v2/https';
import type { ModuleCategory, ModuleId, SystemSettings, UserPlan, UserRecord } from '@edudoc/shared';
import { adminDb } from '../config/firebase.js';

export interface AuthenticatedContext {
  uid: string;
  email: string;
  role: UserRecord['role'];
  plan: UserPlan;
}

const DEFAULT_QUOTAS: SystemSettings['defaultQuotas'] = {
  free: { monthlyGenerations: 50, maxReferences: 10, maxUploadSizeMb: 10 },
  pro: { monthlyGenerations: 500, maxReferences: 100, maxUploadSizeMb: 10 },
  institution: { monthlyGenerations: 5000, maxReferences: 500, maxUploadSizeMb: 10 },
};

export function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export async function requireAuthenticatedUser(request: CallableRequest<unknown>): Promise<AuthenticatedContext> {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Autentikasi diperlukan untuk mengakses layanan EduDoc AI.');
  }

  const uid = request.auth.uid;
  const userSnap = await adminDb.collection('users').doc(uid).get();
  const tokenRole = request.auth.token.role === 'admin' ? 'admin' : null;
  if (!userSnap.exists) {
    return {
      uid,
      email: request.auth.token.email ?? '',
      role: tokenRole ?? 'user',
      plan: 'free',
    };
  }

  const userData = userSnap.data() as Partial<UserRecord>;
  if (userData.status === 'suspended' || userData.status === 'deleted') {
    throw new HttpsError('permission-denied', 'Akun Anda sedang dinonaktifkan. Hubungi administrator.');
  }

  return {
    uid,
    email: userData.email ?? request.auth.token.email ?? '',
    role: tokenRole === 'admin' || userData.role === 'admin' ? 'admin' : 'user',
    plan: userData.plan ?? 'free',
  };
}

export async function requireAdminUser(request: CallableRequest<unknown>): Promise<AuthenticatedContext> {
  const ctx = await requireAuthenticatedUser(request);
  if (ctx.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Akses ditolak. Hanya administrator yang diizinkan.');
  }
  return ctx;
}

export async function enforceRateLimitAndQuota(ctx: AuthenticatedContext): Promise<void> {
  const settingsSnap = await adminDb.collection('systemSettings').doc('global').get();
  const settings = settingsSnap.exists ? (settingsSnap.data() as Partial<SystemSettings>) : {};

  if (settings.maintenanceMode) {
    throw new HttpsError('unavailable', 'Sistem EduDoc AI sedang dalam pemeliharaan terjadwal.');
  }

  const quotas = settings.defaultQuotas ?? DEFAULT_QUOTAS;
  const planQuota = quotas[ctx.plan] ?? DEFAULT_QUOTAS.free;
  const requestsPerMinute = settings.rateLimits?.requestsPerMinute ?? 12;

  const monthId = `${ctx.uid}_${getCurrentMonthKey()}`;
  const monthRef = adminDb.collection('usageStatistics').doc(monthId);
  const monthSnap = await monthRef.get();

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (monthSnap.exists) {
    const data = monthSnap.data() ?? {};
    const monthlyUsed = typeof data.aiGenerationsCount === 'number' ? data.aiGenerationsCount : 0;
    if (monthlyUsed >= planQuota.monthlyGenerations) {
      throw new HttpsError(
        'resource-exhausted',
        `Kuota generasi AI bulanan Anda (${planQuota.monthlyGenerations}) telah tercapai.`,
      );
    }

    const windowStartMs = typeof data.rateWindowStart === 'string' ? Date.parse(data.rateWindowStart) : 0;
    const windowCount = typeof data.rateWindowCount === 'number' ? data.rateWindowCount : 0;

    if (nowMs - windowStartMs < 60_000) {
      if (windowCount >= requestsPerMinute) {
        throw new HttpsError(
          'resource-exhausted',
          'Terlalu banyak permintaan dalam 1 menit. Tunggu sebentar lalu coba lagi.',
        );
      }
      await monthRef.set(
        { rateWindowCount: FieldValue.increment(1), updatedAt: nowIso },
        { merge: true },
      );
    } else {
      await monthRef.set(
        { rateWindowStart: nowIso, rateWindowCount: 1, updatedAt: nowIso },
        { merge: true },
      );
    }
  } else {
    await monthRef.set(
      {
        id: monthId,
        ownerId: ctx.uid,
        period: getCurrentMonthKey(),
        totalDocuments: 0,
        documentsByCategory: {},
        documentsByModule: {},
        aiGenerationsCount: 0,
        aiTokensUsed: 0,
        exportsCount: 0,
        rateWindowStart: nowIso,
        rateWindowCount: 1,
        status: 'active',
        createdAt: nowIso,
        updatedAt: nowIso,
        metadata: {},
      },
      { merge: true },
    );
  }
}

export async function recordGenerationMetrics(params: {
  uid: string;
  moduleType: ModuleId;
  category: ModuleCategory;
  tokensUsed: number;
  createdDocument: boolean;
}): Promise<void> {
  const now = new Date().toISOString();
  const monthKey = getCurrentMonthKey();
  const allTimeRef = adminDb.collection('usageStatistics').doc(params.uid);
  const monthlyRef = adminDb.collection('usageStatistics').doc(`${params.uid}_${monthKey}`);

  const buildUpdate = (period: string) => ({
    ownerId: params.uid,
    period,
    status: 'active',
    updatedAt: now,
    aiGenerationsCount: FieldValue.increment(1),
    aiTokensUsed: FieldValue.increment(params.tokensUsed),
    ...(params.createdDocument
      ? {
          totalDocuments: FieldValue.increment(1),
          [`documentsByCategory.${params.category}`]: FieldValue.increment(1),
          [`documentsByModule.${params.moduleType}`]: FieldValue.increment(1),
        }
      : {}),
  });

  await Promise.all([
    allTimeRef.set({ id: params.uid, createdAt: now, metadata: {}, ...buildUpdate('all-time') }, { merge: true }),
    monthlyRef.set({ id: `${params.uid}_${monthKey}`, createdAt: now, metadata: {}, ...buildUpdate(monthKey) }, { merge: true }),
  ]);
}

export async function recordExportMetrics(uid: string): Promise<void> {
  const now = new Date().toISOString();
  const monthKey = getCurrentMonthKey();
  await Promise.all([
    adminDb.collection('usageStatistics').doc(uid).set(
      { ownerId: uid, period: 'all-time', exportsCount: FieldValue.increment(1), updatedAt: now },
      { merge: true },
    ),
    adminDb.collection('usageStatistics').doc(`${uid}_${monthKey}`).set(
      { ownerId: uid, period: monthKey, exportsCount: FieldValue.increment(1), updatedAt: now },
      { merge: true },
    ),
  ]);
}
