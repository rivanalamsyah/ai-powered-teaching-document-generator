import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import type {
  AssistantChatInput,
  CurriculumReference,
  DocumentTemplate,
  EducationLevelItem,
  GenerationHistoryEntry,
  NotificationItem,
  SubjectItem,
  UploadedReference,
  UsageStatistics,
} from '@edudoc/shared';
import { db, storage } from '@/config/firebase';
import { callBackend, fileToBase64, IS_FIREBASE_STORAGE_ENABLED } from '@/services/backendClient';

function currentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export const catalogService = {
  async getEducationLevels(): Promise<EducationLevelItem[]> {
    const snap = await getDocs(query(collection(db, 'educationLevels'), orderBy('order', 'asc')));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EducationLevelItem, 'id'>) }));
  },

  async getSubjects(): Promise<SubjectItem[]> {
    const snap = await getDocs(query(collection(db, 'subjects'), where('isActive', '==', true)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SubjectItem, 'id'>) }));
  },

  async getCurriculumReferences(curriculum: string, educationLevelCode: string): Promise<CurriculumReference[]> {
    const snap = await getDocs(
      query(
        collection(db, 'curriculumReferences'),
        where('curriculum', '==', curriculum),
        where('educationLevelCode', '==', educationLevelCode),
        limit(20),
      ),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CurriculumReference, 'id'>) }));
  },

  async getUsageStats(uid: string): Promise<{ allTime: UsageStatistics | null; monthly: UsageStatistics | null }> {
    const monthId = `${uid}_${currentMonthKey()}`;
    const [allSnap, monthSnap] = await Promise.all([
      getDoc(doc(db, 'usageStatistics', uid)),
      getDoc(doc(db, 'usageStatistics', monthId)),
    ]);

    return {
      allTime: allSnap.exists() ? { id: allSnap.id, ...(allSnap.data() as Omit<UsageStatistics, 'id'>) } : null,
      monthly: monthSnap.exists() ? { id: monthSnap.id, ...(monthSnap.data() as Omit<UsageStatistics, 'id'>) } : null,
    };
  },

  async listTemplates(ownerId: string): Promise<DocumentTemplate[]> {
    const [publicSnap, ownSnap] = await Promise.all([
      getDocs(query(collection(db, 'documentTemplates'), where('isPublic', '==', true), limit(50))),
      getDocs(query(collection(db, 'documentTemplates'), where('ownerId', '==', ownerId), limit(50))),
    ]);

    const map = new Map<string, DocumentTemplate>();
    for (const d of [...publicSnap.docs, ...ownSnap.docs]) {
      map.set(d.id, { id: d.id, ...(d.data() as Omit<DocumentTemplate, 'id'>) });
    }
    return Array.from(map.values()).sort((a, b) => b.usageCount - a.usageCount);
  },

  async createCustomTemplate(
    ownerId: string,
    payload: Omit<DocumentTemplate, 'id' | 'ownerId' | 'createdBy' | 'isPublic' | 'usageCount' | 'status' | 'createdAt' | 'updatedAt' | 'metadata'>,
  ): Promise<string> {
    const now = new Date().toISOString();
    const res = await addDoc(collection(db, 'documentTemplates'), {
      ...payload,
      ownerId,
      createdBy: ownerId,
      isPublic: false,
      usageCount: 0,
      status: 'active',
      createdAt: now,
      updatedAt: now,
      metadata: {},
    });
    return res.id;
  },

  async listGenerationHistory(ownerId: string, maxItems = 40): Promise<GenerationHistoryEntry[]> {
    const snap = await getDocs(
      query(
        collection(db, 'generationHistory'),
        where('ownerId', '==', ownerId),
        orderBy('createdAt', 'desc'),
        limit(maxItems),
      ),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GenerationHistoryEntry, 'id'>) }));
  },

  async listNotifications(ownerId: string): Promise<NotificationItem[]> {
    const snap = await getDocs(
      query(
        collection(db, 'notifications'),
        where('ownerId', '==', ownerId),
        orderBy('createdAt', 'desc'),
        limit(25),
      ),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationItem, 'id'>) }));
  },

  async markNotificationRead(notificationId: string): Promise<void> {
    await updateDoc(doc(db, 'notifications', notificationId), {
      isRead: true,
      updatedAt: new Date().toISOString(),
    });
  },

  async markAllNotificationsRead(notifications: NotificationItem[]): Promise<void> {
    const unread = notifications.filter((n) => !n.isRead);
    if (unread.length === 0) return;
    const batch = writeBatch(db);
    const now = new Date().toISOString();
    for (const item of unread) {
      batch.update(doc(db, 'notifications', item.id), { isRead: true, updatedAt: now });
    }
    await batch.commit();
  },

  async listReferences(ownerId: string): Promise<UploadedReference[]> {
    const snap = await getDocs(
      query(
        collection(db, 'uploadedReferences'),
        where('ownerId', '==', ownerId),
        orderBy('createdAt', 'desc'),
        limit(30),
      ),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UploadedReference, 'id'>) }));
  },

  async uploadAndProcessReference(
    ownerId: string,
    file: File,
    category = 'Kurikulum & CP',
  ): Promise<{ referenceId: string }> {
    const allowed = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'text/markdown',
    ];
    const lowerName = file.name.toLowerCase();
    const extOk =
      lowerName.endsWith('.pdf') ||
      lowerName.endsWith('.docx') ||
      lowerName.endsWith('.xlsx') ||
      lowerName.endsWith('.txt') ||
      lowerName.endsWith('.md');

    if (!allowed.includes(file.type) && !extOk) {
      throw new Error('Format file tidak didukung. Gunakan PDF, DOCX, XLSX, TXT, atau MD.');
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('Ukuran file maksimal 10 MB.');
    }

    const resolvedMime =
      file.type ||
      (lowerName.endsWith('.xlsx')
        ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        : lowerName.endsWith('.docx')
          ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          : lowerName.endsWith('.pdf')
            ? 'application/pdf'
            : 'text/plain');

    // Spark Plan mode (no Firebase Storage required): send directly to Spark API for text extraction & Firestore save
    if (!IS_FIREBASE_STORAGE_ENABLED) {
      const base64Data = await fileToBase64(file);
      return callBackend<
        { fileName: string; mimeType: string; category: string; base64Data: string },
        { referenceId: string }
      >('processReferenceUpload', {
        fileName: file.name,
        mimeType: resolvedMime,
        category,
        base64Data,
      });
    }

    const now = new Date().toISOString();
    const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const storagePath = `users/${ownerId}/references/${safeName}`;

    const refDoc = await addDoc(collection(db, 'uploadedReferences'), {
      ownerId,
      createdBy: ownerId,
      fileName: file.name,
      category,
      mimeType: resolvedMime,
      sizeBytes: file.size,
      storagePath,
      extractedText: '',
      summary: '',
      keyTopics: [],
      pageCount: 0,
      status: 'uploading',
      createdAt: now,
      updatedAt: now,
      metadata: {},
    });

    await uploadBytes(ref(storage, storagePath), file, {
      contentType: resolvedMime,
    });

    await callBackend<{ referenceId: string }, { referenceId: string; status: string }>(
      'processReferenceDocument',
      { referenceId: refDoc.id },
    );
    return { referenceId: refDoc.id };
  },

  async renameReference(referenceId: string, fileName: string, category?: string): Promise<void> {
    await updateDoc(doc(db, 'uploadedReferences', referenceId), {
      fileName: fileName.trim(),
      ...(category ? { category } : {}),
      updatedAt: new Date().toISOString(),
    });
  },

  async getReferenceDownloadUrl(storagePath: string): Promise<string> {
    return getDownloadURL(ref(storage, storagePath));
  },

  async deleteReference(item: UploadedReference): Promise<void> {
    try {
      await deleteObject(ref(storage, item.storagePath));
    } catch {
      // Ignore if file already removed from Storage
    }
    await deleteDoc(doc(db, 'uploadedReferences', item.id));
  },

  async chatWithAssistant(input: AssistantChatInput): Promise<{ reply: string; suggestedActions: string[] }> {
    return callBackend<AssistantChatInput, { reply: string; suggestedActions: string[] }>(
      'chatTeachingAssistant',
      input,
    );
  },
};
