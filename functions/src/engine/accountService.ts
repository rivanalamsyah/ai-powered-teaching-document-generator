import { HttpsError } from 'firebase-functions/v2/https';
import { adminAuth, adminDb, adminStorage } from '../config/firebase.js';
import type { AuthenticatedContext } from '../middleware/security.js';

const USER_OWNED_COLLECTIONS = [
  'documents',
  'documentVersions',
  'documentTemplates',
  'generationHistory',
  'generationJobs',
  'uploadedReferences',
  'usageStatistics',
  'notifications',
] as const;

async function deleteQueryInBatches(collectionName: string, uid: string): Promise<void> {
  const snap = await adminDb
    .collection(collectionName)
    .where('ownerId', '==', uid)
    .limit(400)
    .get();

  if (snap.empty) return;

  const batch = adminDb.batch();
  for (const docSnap of snap.docs) {
    batch.delete(docSnap.ref);
  }
  await batch.commit();

  if (snap.size === 400) {
    await deleteQueryInBatches(collectionName, uid);
  }
}

export async function deleteUserAccountEngine(params: {
  ctx: AuthenticatedContext;
  confirmationText: string;
}): Promise<{ deleted: boolean }> {
  if (params.confirmationText.trim().toUpperCase() !== 'HAPUS AKUN') {
    throw new HttpsError('invalid-argument', 'Ketik "HAPUS AKUN" untuk mengonfirmasi penghapusan akun.');
  }

  const uid = params.ctx.uid;

  // 1. Delete owned collection documents
  for (const col of USER_OWNED_COLLECTIONS) {
    await deleteQueryInBatches(col, uid);
  }

  // 2. Delete direct user profile & settings docs
  await Promise.all([
    adminDb.collection('users').doc(uid).delete(),
    adminDb.collection('userProfiles').doc(uid).delete(),
    adminDb.collection('userSettings').doc(uid).delete(),
  ]);

  // 3. Delete Firebase Storage files under users/{uid}/
  try {
    const bucket = adminStorage.bucket();
    await bucket.deleteFiles({ prefix: `users/${uid}/` });
  } catch {
    // Storage bucket might have no files for this user
  }

  // 4. Delete Firebase Authentication account
  await adminAuth.deleteUser(uid);

  return { deleted: true };
}
