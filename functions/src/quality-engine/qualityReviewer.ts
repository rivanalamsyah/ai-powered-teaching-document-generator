import { HttpsError } from 'firebase-functions/v2/https';
import { z } from 'zod';
import type { DocumentQualityReview, TeachingDocument } from '@edudoc/shared';
import { adminDb } from '../config/firebase.js';
import type { AuthenticatedContext } from '../middleware/security.js';
import { enforceRateLimitAndQuota, recordGenerationMetrics } from '../middleware/security.js';
import { getAIConfigForModule } from '../ai/configService.js';
import { createAIProvider } from '../ai/geminiProvider.js';

const qualityReviewOutputSchema = z.object({
  overallScore: z.number().min(0).max(100),
  grade: z.enum(['Sangat Baik', 'Baik', 'Perlu Perbaikan']),
  dimensions: z.object({
    completeness: z.number().min(0).max(100),
    consistency: z.number().min(0).max(100),
    alignmentWithObjectives: z.number().min(0).max(100),
    assessmentValidity: z.number().min(0).max(100),
    cognitiveDepth: z.number().min(0).max(100),
    logicalAccuracy: z.number().min(0).max(100),
    questionQuality: z.number().min(0).max(100),
    answerKeyAccuracy: z.number().min(0).max(100),
    timeAllocationConsistency: z.number().min(0).max(100),
  }),
  strengths: z.array(z.string()),
  unverifiedClaims: z.array(z.string()),
  issues: z.array(
    z.object({
      sectionId: z.string(),
      sectionHeading: z.string(),
      severity: z.enum(['low', 'medium', 'high']),
      dimension: z.string(),
      description: z.string(),
      suggestedFix: z.string(),
    }),
  ),
});

export async function runDocumentQualityReview(params: {
  ctx: AuthenticatedContext;
  documentId: string;
  geminiApiKey: string;
}): Promise<DocumentQualityReview> {
  if (!params.documentId) {
    throw new HttpsError('invalid-argument', 'documentId wajib diisi.');
  }

  await enforceRateLimitAndQuota(params.ctx);

  const docRef = adminDb.collection('documents').doc(params.documentId);
  const snap = await docRef.get();
  if (!snap.exists) {
    throw new HttpsError('not-found', 'Dokumen tidak ditemukan.');
  }

  const docData = snap.data() as TeachingDocument;
  if (docData.ownerId !== params.ctx.uid) {
    throw new HttpsError('permission-denied', 'Anda tidak memiliki izin meninjau dokumen ini.');
  }

  const aiConfig = await getAIConfigForModule(docData.moduleType);
  const provider = createAIProvider(params.geminiApiKey);

  const sectionIndex = (docData.normalizedModel?.sections ?? []).map((s) => ({
    id: s.id,
    heading: s.heading,
    preview: [
      ...(s.paragraphs ?? []),
      ...(s.bullets ?? []),
      ...(s.numberedList ?? []),
      ...(s.table ? [`[Tabel: ${s.table.headers.join(' | ')} (${s.table.rows.length} baris)]`] : []),
    ]
      .join(' ')
      .slice(0, 600),
  }));

  const systemInstruction = [
    'Anda adalah Educational Quality Reviewer (Auditor Mutu Pedagogis) profesional.',
    'Audit dokumen pembelajaran berikut pada 9 dimensi mutu (skor 0–100): completeness, consistency, alignmentWithObjectives, assessmentValidity, cognitiveDepth, logicalAccuracy, questionQuality, answerKeyAccuracy, timeAllocationConsistency.',
    'Tandai dalam unverifiedClaims setiap kode kurikulum, nomor regulasi, atau referensi akademik yang perlu diverifikasi guru.',
    'Untuk setiap kekurangan pada issues, gunakan sectionId yang tepat dari daftar bagian dokumen dan berikan suggestedFix yang konkret agar bisa langsung diperbaiki oleh AI.',
    'Kembalikan HANYA JSON valid sesuai skema: {"overallScore": number, "grade": "Sangat Baik|Baik|Perlu Perbaikan", "dimensions": {"completeness": number, "consistency": number, "alignmentWithObjectives": number, "assessmentValidity": number, "cognitiveDepth": number, "logicalAccuracy": number, "questionQuality": number, "answerKeyAccuracy": number, "timeAllocationConsistency": number}, "strengths": ["string"], "unverifiedClaims": ["string"], "issues": [{"sectionId": "string", "sectionHeading": "string", "severity": "low|medium|high", "dimension": "string", "description": "string", "suggestedFix": "string"}]}.',
  ].join('\n\n');

  const res = await provider.generateStructuredJson({
    systemInstruction,
    prompt: [
      `Judul: ${docData.title}`,
      `Modul: ${docData.moduleType} | Jenjang: ${docData.educationLevel} | Mapel: ${docData.subject} | Kelas: ${docData.gradeLevel} | Kurikulum: ${docData.curriculum}`,
      `Struktur Bagian:\n${JSON.stringify(sectionIndex, null, 2)}`,
    ].join('\n\n'),
    config: { ...aiConfig, temperature: 0.25, maxOutputTokens: 3072 },
  });

  const cleaned = res.text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();
  const checked = qualityReviewOutputSchema.safeParse(JSON.parse(cleaned));
  if (!checked.success) {
    throw new HttpsError('internal', `Output Quality Reviewer tidak valid: ${checked.error.message}`);
  }

  const review: DocumentQualityReview = {
    ...checked.data,
    reviewedAt: new Date().toISOString(),
    modelUsed: res.modelUsed,
  };

  await docRef.update({
    qualityReview: review,
    updatedAt: review.reviewedAt,
  });

  await recordGenerationMetrics({
    uid: params.ctx.uid,
    moduleType: docData.moduleType,
    category: docData.category,
    tokensUsed: res.inputTokens + res.outputTokens,
    createdDocument: false,
  });

  return review;
}
