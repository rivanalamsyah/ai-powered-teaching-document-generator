import { HttpsError } from 'firebase-functions/v2/https';
import {
  exportRequestSchema,
  renderNormalizedModelToHtml,
  type ExportFormat,
  type ExportMode,
  type NormalizedDocumentModel,
  type TeachingDocument,
} from '@edudoc/shared';
import { adminDb, adminStorage } from '../config/firebase.js';
import type { AuthenticatedContext } from '../middleware/security.js';
import { recordExportMetrics } from '../middleware/security.js';
import { renderDocxBuffer } from './docxRenderer.js';
import { renderPdfBuffer } from './pdfRenderer.js';
import { renderXlsxBuffer } from './xlsxRenderer.js';
import { renderPptxBuffer } from './pptxRenderer.js';

function applyExportModeFilter(
  model: NormalizedDocumentModel,
  mode: ExportMode,
): NormalizedDocumentModel {
  if (mode === 'default' || mode === 'full_with_explanations') {
    return model;
  }

  const answerSectionIds = new Set(['kunci', 'kunci-kuis', 'penskoran', 'interpretasi']);
  const questionSectionIds = new Set(['tujuan', 'petunjuk', 'info-kuis', 'butir-soal', 'soal-kuis', 'kisi-kisi']);

  if (mode === 'questions_only') {
    const filteredSections = model.sections
      .filter((s) => !answerSectionIds.has(s.id))
      .map((s) => {
        // Strip answer columns if exporting question-bank table without answers
        if (s.id === 'tabel-soal' && s.table) {
          const keepIdx = [0, 1, 2, 3, 4, 5, 8];
          return {
            ...s,
            table: {
              ...s.table,
              headers: keepIdx.map((i) => s.table!.headers[i] ?? '').filter(Boolean),
              rows: s.table.rows.map((r) => keepIdx.map((i) => r[i] ?? '')),
            },
          };
        }
        if (s.id.startsWith('hots-') && s.paragraphs) {
          return {
            ...s,
            paragraphs: s.paragraphs.filter(
              (p) => !p.startsWith('Kunci Jawaban:') && !p.startsWith('Analisis Kognitif:'),
            ),
            table: undefined,
          };
        }
        return s;
      });
    return {
      ...model,
      title: `${model.title} (Naskah Soal)`,
      sections: filteredSections,
    };
  }

  // answer_key_only
  const keySections = model.sections.filter(
    (s) => answerSectionIds.has(s.id) || s.id === 'kisi-kisi' || s.id === 'tabel-soal' || !questionSectionIds.has(s.id),
  );
  return {
    ...model,
    title: `${model.title} (Kunci Jawaban & Pembahasan)`,
    sections: keySections.length > 0 ? keySections : model.sections,
  };
}

const MIME_MAP: Record<ExportFormat, string> = {
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  html: 'text/html; charset=utf-8',
};

function validateExportBuffer(format: ExportFormat, buffer: Buffer): void {
  if (!buffer || buffer.length < 100) {
    throw new HttpsError('internal', `File hasil ekspor ${format.toUpperCase()} kosong atau rusak.`);
  }
  if (format === 'pdf' && buffer.subarray(0, 4).toString('utf8') !== '%PDF') {
    throw new HttpsError('internal', 'Validasi file PDF gagal (header biner %PDF tidak valid).');
  }
  if (
    (format === 'docx' || format === 'xlsx' || format === 'pptx') &&
    buffer.subarray(0, 2).toString('utf8') !== 'PK'
  ) {
    throw new HttpsError('internal', `Validasi file ${format.toUpperCase()} gagal (arsip OpenXML tidak valid).`);
  }
}

function renderStandaloneHtml(title: string, bodyHtml: string): Buffer {
  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<title>${title}</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; max-width: 860px; margin: 32px auto; padding: 0 24px; line-height: 1.65; }
  h1 { color: #0f172a; border-bottom: 2px solid #2563eb; padding-bottom: 8px; }
  h2 { color: #1e3a8a; margin-top: 24px; }
  table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 14px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; vertical-align: top; }
  th { background: #eff6ff; color: #1e3a8a; }
  blockquote { border-left: 4px solid #2563eb; background: #f8fafc; padding: 10px 14px; margin: 14px 0; }
</style>
</head>
<body>${bodyHtml}</body>
</html>`;
  return Buffer.from(html, 'utf-8');
}

export async function runDocumentExport(params: {
  ctx: AuthenticatedContext;
  rawInput: unknown;
}): Promise<{
  format: ExportFormat;
  storagePath: string;
  fileName: string;
  downloadUrl: string;
  sizeBytes: number;
}> {
  const parsed = exportRequestSchema.safeParse(params.rawInput);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.message);
  }

  const { documentId, format, exportMode } = parsed.data;
  const docRef = adminDb.collection('documents').doc(documentId);
  const snap = await docRef.get();

  if (!snap.exists) {
    throw new HttpsError('not-found', 'Dokumen tidak ditemukan.');
  }

  const docData = snap.data() as TeachingDocument;
  // STRICT PRIVACY: Only the document owner may export their private document
  if (docData.ownerId !== params.ctx.uid) {
    throw new HttpsError('permission-denied', 'Anda tidak memiliki izin mengekspor dokumen ini.');
  }

  const targetModel = applyExportModeFilter(docData.normalizedModel, exportMode);

  let fileBuffer: Buffer;
  switch (format) {
    case 'docx':
      fileBuffer = await renderDocxBuffer(targetModel);
      break;
    case 'pdf':
      fileBuffer = await renderPdfBuffer(targetModel);
      break;
    case 'xlsx':
      fileBuffer = await renderXlsxBuffer(targetModel);
      break;
    case 'pptx':
      fileBuffer = await renderPptxBuffer(targetModel);
      break;
    case 'html': {
      const htmlBody =
        exportMode === 'default' && docData.htmlContent
          ? docData.htmlContent
          : renderNormalizedModelToHtml(targetModel);
      fileBuffer = renderStandaloneHtml(targetModel.title, htmlBody);
      break;
    }
  }

  validateExportBuffer(format, fileBuffer);

  const safeTitle = docData.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'edudoc';
  const modeSuffix = exportMode && exportMode !== 'default' ? `_${exportMode}` : '';
  const fileName = `${safeTitle}${modeSuffix}.${format}`;
  const storagePath = `users/${params.ctx.uid}/exports/${documentId}/${fileName}`;

  const bucket = adminStorage.bucket();
  const file = bucket.file(storagePath);
  await file.save(fileBuffer, {
    contentType: MIME_MAP[format],
    metadata: {
      cacheControl: 'private, max-age=3600',
      contentDisposition: `attachment; filename="${fileName}"`,
    },
  });

  let downloadUrl = '';
  try {
    const [signed] = await file.getSignedUrl({
      action: 'read',
      expires: Date.now() + 1000 * 60 * 60 * 24, // 24 hours
    });
    downloadUrl = signed;
  } catch {
    // Fallback for local emulator where IAM signBlob is not available
    downloadUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(storagePath)}?alt=media`;
  }

  const now = new Date().toISOString();
  await docRef.update({
    [`exports.${format}`]: {
      format,
      storagePath,
      fileName,
      sizeBytes: fileBuffer.length,
      exportedAt: now,
    },
    updatedAt: now,
  });

  await recordExportMetrics(params.ctx.uid);

  return {
    format,
    storagePath,
    fileName,
    downloadUrl,
    sizeBytes: fileBuffer.length,
  };
}
