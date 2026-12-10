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
  startAfter,
  updateDoc,
  where,
  type DocumentSnapshot,
  type QueryConstraint,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { getDownloadURL, ref } from 'firebase/storage';
import type {
  AITextRefineInput,
  DocumentStatus,
  DocumentVersion,
  ExportFormat,
  GenerateDocumentRequest,
  ModuleCategory,
  TeachingDocument,
} from '@edudoc/shared';
import { db, functions, storage } from '@/config/firebase';

export interface DocumentListParams {
  ownerId: string;
  category?: ModuleCategory | 'all';
  status?: DocumentStatus | 'all';
  favoritesOnly?: boolean;
  pageSize?: number;
  cursor?: DocumentSnapshot | null;
}

export interface DocumentListResult {
  items: TeachingDocument[];
  lastDoc: DocumentSnapshot | null;
  hasMore: boolean;
}

export interface GenerateDocumentResponse {
  documentId: string;
  jobId: string;
  title: string;
}

export interface ExportDocumentResponse {
  format: ExportFormat;
  storagePath: string;
  fileName: string;
  downloadUrl: string;
  sizeBytes: number;
}

export interface RefineTextResponse {
  refinedText: string;
}

export const documentService = {
  async listDocuments(params: DocumentListParams): Promise<DocumentListResult> {
    const pageSize = params.pageSize ?? 12;
    const constraints: QueryConstraint[] = [where('ownerId', '==', params.ownerId)];

    if (params.category && params.category !== 'all') {
      constraints.push(where('category', '==', params.category));
    }
    if (params.status && params.status !== 'all') {
      constraints.push(where('status', '==', params.status));
    }
    if (params.favoritesOnly) {
      constraints.push(where('isFavorite', '==', true));
    }

    constraints.push(orderBy('updatedAt', 'desc'));
    if (params.cursor) {
      constraints.push(startAfter(params.cursor));
    }
    constraints.push(limit(pageSize + 1));

    const snap = await getDocs(query(collection(db, 'documents'), ...constraints));
    const hasMore = snap.docs.length > pageSize;
    const sliced = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    const items = sliced.map((d) => ({ id: d.id, ...(d.data() as Omit<TeachingDocument, 'id'>) }));

    return {
      items,
      lastDoc: sliced.length > 0 ? sliced[sliced.length - 1]! : null,
      hasMore,
    };
  },

  async getDocumentById(documentId: string): Promise<TeachingDocument | null> {
    const snap = await getDoc(doc(db, 'documents', documentId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<TeachingDocument, 'id'>) };
  },

  async saveDocumentContent(params: {
    documentId: string;
    ownerId: string;
    title: string;
    htmlContent: string;
    currentVersion: number;
    changeNote?: string;
    createVersionSnapshot?: boolean;
  }): Promise<number> {
    const now = new Date().toISOString();
    const nextVersion = params.createVersionSnapshot ? params.currentVersion + 1 : params.currentVersion;

    await updateDoc(doc(db, 'documents', params.documentId), {
      title: params.title,
      htmlContent: params.htmlContent,
      currentVersion: nextVersion,
      updatedAt: now,
    });

    if (params.createVersionSnapshot) {
      await addDoc(collection(db, 'documentVersions'), {
        documentId: params.documentId,
        ownerId: params.ownerId,
        createdBy: params.ownerId,
        versionNumber: nextVersion,
        title: params.title,
        htmlContent: params.htmlContent,
        structuredContent: {},
        changeNote: params.changeNote || `Pembaruan versi ${nextVersion}`,
        status: 'active',
        createdAt: now,
        updatedAt: now,
        metadata: {},
      });
    }

    return nextVersion;
  },

  async updateDocumentMeta(
    documentId: string,
    patch: Partial<Pick<TeachingDocument, 'title' | 'status' | 'isFavorite' | 'tags'>>,
  ): Promise<void> {
    await updateDoc(doc(db, 'documents', documentId), {
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  },

  async duplicateDocument(docItem: TeachingDocument, ownerId: string): Promise<string> {
    const now = new Date().toISOString();
    const { id: _ignored, ...rest } = docItem;
    const created = await addDoc(collection(db, 'documents'), {
      ...rest,
      ownerId,
      createdBy: ownerId,
      title: `${docItem.title} (Salinan)`,
      status: 'draft',
      currentVersion: 1,
      exports: {},
      createdAt: now,
      updatedAt: now,
    });
    return created.id;
  },

  async deleteDocument(documentId: string): Promise<void> {
    await deleteDoc(doc(db, 'documents', documentId));
  },

  async listVersions(documentId: string, ownerId: string): Promise<DocumentVersion[]> {
    const q = query(
      collection(db, 'documentVersions'),
      where('documentId', '==', documentId),
      where('ownerId', '==', ownerId),
      orderBy('versionNumber', 'desc'),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DocumentVersion, 'id'>) }));
  },

  async generateDocument(request: GenerateDocumentRequest): Promise<GenerateDocumentResponse> {
    const fn = httpsCallable<GenerateDocumentRequest, GenerateDocumentResponse>(functions, 'generateDocument');
    const result = await fn(request);
    return result.data;
  },

  async exportDocument(documentId: string, format: ExportFormat): Promise<ExportDocumentResponse> {
    const fn = httpsCallable<{ documentId: string; format: ExportFormat }, ExportDocumentResponse>(
      functions,
      'exportDocument',
    );
    const result = await fn({ documentId, format });
    return result.data;
  },

  async refineText(input: AITextRefineInput): Promise<RefineTextResponse> {
    const fn = httpsCallable<AITextRefineInput, RefineTextResponse>(functions, 'refineDocumentText');
    const result = await fn(input);
    return result.data;
  },

  async getStorageFileUrl(storagePath: string): Promise<string> {
    return getDownloadURL(ref(storage, storagePath));
  },
};
