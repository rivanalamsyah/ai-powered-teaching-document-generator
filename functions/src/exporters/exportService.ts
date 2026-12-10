import { HttpsError } from 'firebase-functions/v2/https';
import {
  exportRequestSchema,
  renderNormalizedModelToHtml,
  type ExportFormat,
  type TeachingDocument,
} from '@edudoc/shared';
import { adminDb, adminStorage } from '../config/firebase.js';
import type { AuthenticatedContext } from '../middleware/security.js';
import { recordExportMetrics } from '../middleware/security.js';
import { renderDocxBuffer } from './docxRenderer.js';
import { renderPdfBuffer } from './pdfRenderer.js';
import { renderXlsxBuffer } from './xlsxRenderer.js';
import { renderPptxBuffer } from './pptxRenderer.js';

const MIME_MAP: Record<ExportFormat, string> = {
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  html: 'text/html; charset=utf-8',
};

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

  const { documentId, format } = parsed.data;
  const docRef = adminDb.collection('documents').doc(documentId);
  const snap = await docRef.get();

  if (!snap.exists) {
    throw new HttpsError('not-found', 'Dokumen tidak ditemukan.');
  }

  const docData = snap.data() as TeachingDocument;
  if (docData.ownerId !== params.ctx.uid && params.ctx.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Anda tidak memiliki izin mengekspor dokumen ini.');
  }

  let fileBuffer: Buffer;
  switch (format) {
    case 'docx':
      fileBuffer = await renderDocxBuffer(docData.normalizedModel);
      break;
    case 'pdf':
      fileBuffer = await renderPdfBuffer(docData.normalizedModel);
      break;
    case 'xlsx':
      fileBuffer = await renderXlsxBuffer(docData.normalizedModel);
      break;
    case 'pptx':
      fileBuffer = await renderPptxBuffer(docData.normalizedModel);
      break;
    case 'html': {
      const htmlBody = docData.htmlContent || renderNormalizedModelToHtml(docData.normalizedModel);
      fileBuffer = renderStandaloneHtml(docData.title, htmlBody);
      break;
    }
  }

  const safeTitle = docData.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'edudoc';
  const fileName = `${safeTitle}.${format}`;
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
