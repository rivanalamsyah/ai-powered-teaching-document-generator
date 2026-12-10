import { HttpsError } from 'firebase-functions/v2/https';
import ExcelJS from 'exceljs';
import mammoth from 'mammoth';
import pdfParse from 'pdf-parse';
import { z } from 'zod';
import type { UploadedReference } from '@edudoc/shared';
import { adminDb, adminStorage } from '../config/firebase.js';
import type { AuthenticatedContext } from '../middleware/security.js';
import { getAIConfigForModule } from '../ai/configService.js';
import { createAIProvider } from '../ai/geminiProvider.js';

const summarySchema = z.object({
  summary: z.string(),
  keyTopics: z.array(z.string()).max(12),
});

export async function processReferenceDocumentEngine(params: {
  ctx: AuthenticatedContext;
  referenceId: string;
  geminiApiKey: string;
}): Promise<{ referenceId: string; status: string }> {
  const refDocRef = adminDb.collection('uploadedReferences').doc(params.referenceId);
  const snap = await refDocRef.get();

  if (!snap.exists) {
    throw new HttpsError('not-found', 'Dokumen referensi tidak ditemukan.');
  }

  const data = snap.data() as UploadedReference;
  if (data.ownerId !== params.ctx.uid) {
    throw new HttpsError('permission-denied', 'Anda tidak memiliki akses ke dokumen referensi ini.');
  }

  await refDocRef.update({ status: 'processing', updatedAt: new Date().toISOString() });

  try {
    const bucket = adminStorage.bucket();
    const [buffer] = await bucket.file(data.storagePath).download();

    let extractedText = '';
    let pageCount = 1;

    if (data.mimeType === 'application/pdf' || data.fileName.toLowerCase().endsWith('.pdf')) {
      const parsed = await pdfParse(buffer);
      extractedText = parsed.text ?? '';
      pageCount = parsed.numpages || 1;
    } else if (
      data.mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      data.fileName.toLowerCase().endsWith('.docx')
    ) {
      const parsed = await mammoth.extractRawText({ buffer });
      extractedText = parsed.value ?? '';
      pageCount = Math.max(1, Math.ceil(extractedText.length / 2500));
    } else if (
      data.mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      data.fileName.toLowerCase().endsWith('.xlsx')
    ) {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
      const sheetTexts: string[] = [];
      workbook.eachSheet((sheet) => {
        const rows: string[] = [];
        sheet.eachRow((row) => {
          const vals = row.values;
          if (Array.isArray(vals)) {
            const cells = vals
              .slice(1)
              .map((v) => (v === null || v === undefined ? '' : String(v)))
              .filter(Boolean);
            if (cells.length > 0) rows.push(cells.join(' | '));
          }
        });
        if (rows.length > 0) {
          sheetTexts.push(`[Sheet: ${sheet.name}]\n${rows.join('\n')}`);
        }
      });
      extractedText = sheetTexts.join('\n\n');
      pageCount = Math.max(1, workbook.worksheets.length);
    } else {
      extractedText = buffer.toString('utf-8');
      pageCount = Math.max(1, Math.ceil(extractedText.length / 2500));
    }

    const trimmedText = extractedText.replace(/\s+\n/g, '\n').trim().slice(0, 60_000);
    if (trimmedText.length < 20) {
      throw new Error('Teks tidak dapat diekstrak dari dokumen ini (kemungkinan PDF hasil scan gambar).');
    }

    const aiConfig = await getAIConfigForModule('reference-reader');
    const aiProvider = createAIProvider(params.geminiApiKey);
    const aiResponse = await aiProvider.generateStructuredJson({
      systemInstruction:
        'Anda adalah analis dokumen kurikulum dan bahan ajar. Ringkas dokumen berikut dalam Bahasa Indonesia yang terstruktur dan identifikasi 5-10 topik/konsep kunci. Kembalikan HANYA JSON: {"summary": "string", "keyTopics": ["string"]}.',
      prompt: `Nama file: ${data.fileName}\n\nIsi dokumen:\n${trimmedText.slice(0, 15_000)}`,
      config: { ...aiConfig, temperature: 0.3, maxOutputTokens: 2048 },
    });

    let summary = trimmedText.slice(0, 400);
    let keyTopics: string[] = [];
    try {
      const parsed = summarySchema.safeParse(JSON.parse(aiResponse.text.replace(/```json|```/g, '').trim()));
      if (parsed.success) {
        summary = parsed.data.summary;
        keyTopics = parsed.data.keyTopics;
      }
    } catch {
      // keep fallback summary
    }

    const now = new Date().toISOString();
    await refDocRef.update({
      extractedText: trimmedText,
      summary,
      keyTopics,
      pageCount,
      status: 'ready',
      updatedAt: now,
    });

    await adminDb.collection('notifications').add({
      ownerId: params.ctx.uid,
      createdBy: 'system',
      type: 'reference_ready',
      title: 'Dokumen referensi siap digunakan',
      message: `"${data.fileName}" telah diekstrak (${pageCount} halaman) dan siap dijadikan konteks AI.`,
      actionUrl: '/references',
      isRead: false,
      status: 'active',
      createdAt: now,
      updatedAt: now,
      metadata: { referenceId: params.referenceId },
    });

    return { referenceId: params.referenceId, status: 'ready' };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Gagal memproses file referensi.';
    await refDocRef.update({
      status: 'failed',
      errorMessage,
      updatedAt: new Date().toISOString(),
    });
    throw new HttpsError('internal', errorMessage);
  }
}
