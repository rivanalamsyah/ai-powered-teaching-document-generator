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
import { getDownloadURL, ref } from 'firebase/storage';
import {
  MODULE_MAP,
  renderNormalizedModelToHtml,
  type AITextRefineInput,
  type DocumentQualityReview,
  type DocumentSection,
  type DocumentStatus,
  type DocumentVersion,
  type ExportFormat,
  type ExportMode,
  type GenerateDocumentRequest,
  type GeneratorModuleId,
  type ModuleCategory,
  type NormalizedDocumentModel,
  type RegenerateSectionInput,
  type TeachingDocument,
} from '@edudoc/shared';
import { db, storage } from '@/config/firebase';
import { callBackend } from '@/services/backendClient';

export type DocumentSortOption =
  | 'updatedAt_desc'
  | 'updatedAt_asc'
  | 'createdAt_desc'
  | 'title_asc'
  | 'title_desc';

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

export interface CreateManualDocumentParams {
  ownerId: string;
  authorName: string;
  institutionName: string;
  moduleType: GeneratorModuleId;
  title: string;
  subject: string;
  gradeLevel: string;
  educationLevel: string;
  curriculum: string;
  topic: string;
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
  mimeType?: string;
  base64Data?: string;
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

  async createManualDocument(params: CreateManualDocumentParams): Promise<string> {
    const now = new Date().toISOString();
    const modDef = MODULE_MAP[params.moduleType];

    const normalizedModel: NormalizedDocumentModel = {
      title: params.title.trim(),
      subtitle: `${modDef.name} • ${params.subject} (${params.gradeLevel})`,
      moduleType: params.moduleType,
      requiresCover: modDef.requiresCover,
      identity: {
        institutionName: params.institutionName || 'Satuan Pendidikan',
        authorName: params.authorName || 'Pendidik',
        educationLevel: params.educationLevel,
        subject: params.subject,
        gradeLevel: params.gradeLevel,
        curriculum: params.curriculum,
        academicYear: '2026/2027',
        semester: 'Ganjil',
        topic: params.topic || params.title,
        timeAllocation: '2 x 45 menit',
      },
      summary: `Dokumen ${modDef.shortName} untuk mata pelajaran ${params.subject}.`,
      sections: [
        {
          id: 'tujuan',
          heading: 'Tujuan Pembelajaran',
          level: 2,
          numberedList: ['Tuliskan tujuan pembelajaran utama di sini.'],
        },
        {
          id: 'konten',
          heading: 'Isi & Aktivitas Pembelajaran',
          level: 2,
          paragraphs: ['Mulai menyunting konten pembelajaran Anda di Smart Document Editor.'],
        },
      ],
      footerNote: `Dibuat dengan EduDoc AI • ${params.institutionName || 'EduDoc AI'}`,
      generatedAt: now,
    };

    const htmlContent = renderNormalizedModelToHtml(normalizedModel);

    const created = await addDoc(collection(db, 'documents'), {
      ownerId: params.ownerId,
      createdBy: params.ownerId,
      moduleType: params.moduleType,
      category: modDef.category,
      title: params.title.trim(),
      summary: normalizedModel.summary,
      educationLevel: params.educationLevel,
      subject: params.subject,
      gradeLevel: params.gradeLevel,
      curriculum: params.curriculum,
      topic: params.topic || params.title,
      language: 'id',
      structuredContent: {},
      normalizedModel,
      htmlContent,
      currentVersion: 1,
      tags: [modDef.shortName, params.subject],
      isFavorite: false,
      exports: {},
      referenceIds: [],
      status: 'draft',
      createdAt: now,
      updatedAt: now,
      metadata: { source: 'manual' },
    });

    await addDoc(collection(db, 'documentVersions'), {
      documentId: created.id,
      ownerId: params.ownerId,
      createdBy: params.ownerId,
      versionNumber: 1,
      title: params.title.trim(),
      htmlContent,
      structuredContent: {},
      changeNote: 'Dokumen baru dibuat secara manual',
      status: 'active',
      createdAt: now,
      updatedAt: now,
      metadata: {},
    });

    return created.id;
  },

  async getDocumentById(documentId: string): Promise<TeachingDocument | null> {
    const snap = await getDoc(doc(db, 'documents', documentId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<TeachingDocument, 'id'>) };
  },

  async renameDocument(documentId: string, title: string): Promise<void> {
    await updateDoc(doc(db, 'documents', documentId), {
      title: title.trim(),
      updatedAt: new Date().toISOString(),
    });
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
    return callBackend<GenerateDocumentRequest, GenerateDocumentResponse>('generateDocument', request);
  },

  async exportDocument(
    documentId: string,
    format: ExportFormat,
    exportMode: ExportMode = 'default',
  ): Promise<ExportDocumentResponse> {
    return callBackend<
      { documentId: string; format: ExportFormat; exportMode: ExportMode },
      ExportDocumentResponse
    >('exportDocument', { documentId, format, exportMode });
  },

  async refineText(input: AITextRefineInput): Promise<RefineTextResponse> {
    return callBackend<AITextRefineInput, RefineTextResponse>('refineDocumentText', input);
  },

  async regenerateSection(
    input: RegenerateSectionInput,
  ): Promise<{ htmlContent: string; currentVersion: number; section: DocumentSection }> {
    return callBackend<
      RegenerateSectionInput,
      { htmlContent: string; currentVersion: number; section: DocumentSection }
    >('regenerateDocumentSection', input);
  },

  async reviewDocumentQuality(documentId: string): Promise<DocumentQualityReview> {
    return callBackend<{ documentId: string }, DocumentQualityReview>('reviewDocumentQuality', {
      documentId,
    });
  },

  async getStorageFileUrl(storagePath: string): Promise<string> {
    return getDownloadURL(ref(storage, storagePath));
  },
};
