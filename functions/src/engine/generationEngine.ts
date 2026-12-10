import { HttpsError } from 'firebase-functions/v2/https';
import {
  generateDocumentRequestSchema,
  getModuleById,
  MODULE_INPUT_SCHEMAS,
  MODULE_OUTPUT_SCHEMAS,
  normalizeModuleOutput,
  renderNormalizedModelToHtml,
  type DocumentIdentityBlock,
  type GeneratorModuleId,
  type UploadedReference,
} from '@edudoc/shared';
import { adminDb } from '../config/firebase.js';
import type { AuthenticatedContext } from '../middleware/security.js';
import { enforceRateLimitAndQuota, recordGenerationMetrics } from '../middleware/security.js';
import { getAIConfigForModule } from '../ai/configService.js';
import { createAIProvider } from '../ai/geminiProvider.js';
import { buildModulePrompt } from '../ai/prompts/modulePrompts.js';

function extractJsonObject(rawText: string): unknown {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

async function loadReferenceContext(uid: string, referenceIds: string[]): Promise<string> {
  if (!referenceIds || referenceIds.length === 0) return '';
  const chunks: string[] = [];
  for (const refId of referenceIds.slice(0, 5)) {
    const snap = await adminDb.collection('uploadedReferences').doc(refId).get();
    if (!snap.exists) continue;
    const data = snap.data() as Partial<UploadedReference>;
    if (data.ownerId !== uid || data.status !== 'ready') continue;
    const excerpt = (data.extractedText || data.summary || '').slice(0, 4000);
    chunks.push(`[Referensi: ${data.fileName}]\nRingkasan: ${data.summary ?? ''}\nKonten:\n${excerpt}`);
  }
  return chunks.join('\n\n---\n\n');
}

export async function runDocumentGenerationEngine(params: {
  ctx: AuthenticatedContext;
  rawInput: unknown;
  geminiApiKey: string;
}): Promise<{ documentId: string; jobId: string; title: string }> {
  const startTime = Date.now();
  const parsedRequest = generateDocumentRequestSchema.safeParse(params.rawInput);
  if (!parsedRequest.success) {
    throw new HttpsError('invalid-argument', `Permintaan tidak valid: ${parsedRequest.error.message}`);
  }

  const moduleType: GeneratorModuleId = parsedRequest.data.moduleType;
  const inputSchema = MODULE_INPUT_SCHEMAS[moduleType];
  const validatedInput = inputSchema.safeParse(parsedRequest.data.payload);
  if (!validatedInput.success) {
    throw new HttpsError(
      'invalid-argument',
      `Data formulir tidak valid: ${validatedInput.error.issues.map((i) => i.message).join(', ')}`,
    );
  }

  const payload = validatedInput.data as Record<string, unknown>;
  const modDef = getModuleById(moduleType);

  await enforceRateLimitAndQuota(params.ctx);

  const now = new Date().toISOString();
  const jobRef = adminDb.collection('generationJobs').doc();
  await jobRef.set({
    id: jobRef.id,
    ownerId: params.ctx.uid,
    createdBy: params.ctx.uid,
    moduleType,
    inputPayload: payload,
    status: 'processing',
    progress: 15,
    startedAt: now,
    createdAt: now,
    updatedAt: now,
    metadata: {},
  });

  try {
    const referenceIds = Array.isArray(payload.referenceIds) ? (payload.referenceIds as string[]) : [];
    const referenceContext = await loadReferenceContext(params.ctx.uid, referenceIds);
    const aiConfig = await getAIConfigForModule(moduleType);
    const aiProvider = createAIProvider(params.geminiApiKey);

    // Load dynamic admin prompt override from Firestore promptTemplates if active
    let dynamicOverride: { roleInstruction?: string; pedagogicalGuidelines?: string } | null = null;
    try {
      const ptSnap = await adminDb.collection('promptTemplates').doc(moduleType).get();
      if (ptSnap.exists && ptSnap.data()?.isActive !== false) {
        dynamicOverride = {
          roleInstruction: ptSnap.data()?.roleInstruction,
          pedagogicalGuidelines: ptSnap.data()?.pedagogicalGuidelines,
        };
      }
    } catch {
      // Fallback to built-in prompt spec
    }

    const { systemInstruction, prompt } = buildModulePrompt({
      moduleType,
      payload,
      referenceContext,
      dynamicOverride,
    });

    await jobRef.update({ progress: 40, updatedAt: new Date().toISOString() });

    const aiResult = await aiProvider.generateStructuredJson({
      systemInstruction,
      prompt,
      config: aiConfig,
    });

    await jobRef.update({ progress: 75, updatedAt: new Date().toISOString() });

    const outputSchema = MODULE_OUTPUT_SCHEMAS[moduleType];
    let structuredOutput: Record<string, unknown>;

    try {
      const parsedJson = extractJsonObject(aiResult.text);
      const checked = outputSchema.safeParse(parsedJson);
      if (checked.success) {
        structuredOutput = checked.data as Record<string, unknown>;
      } else {
        // Attempt one repair call with validation error feedback
        const repairResult = await aiProvider.generateStructuredJson({
          systemInstruction,
          prompt: `Perbaiki JSON berikut agar 100% sesuai skema.\nError validasi: ${checked.error.message}\nJSON sebelumnya:\n${aiResult.text}`,
          config: { ...aiConfig, temperature: 0.2 },
        });
        const repairedJson = extractJsonObject(repairResult.text);
        const rechecked = outputSchema.safeParse(repairedJson);
        if (!rechecked.success) {
          throw new Error(`Output AI gagal validasi skema: ${rechecked.error.message}`);
        }
        structuredOutput = rechecked.data as Record<string, unknown>;
      }
    } catch (parseErr) {
      throw new HttpsError(
        'internal',
        parseErr instanceof Error ? parseErr.message : 'Gagal memproses output terstruktur dari Gemini AI.',
      );
    }

    const identity: DocumentIdentityBlock = {
      institutionName: String(payload.institutionName ?? ''),
      authorName: String(payload.authorName ?? ''),
      authorIdNumber: payload.authorIdNumber ? String(payload.authorIdNumber) : undefined,
      educationLevel: String(payload.educationLevel ?? 'sma'),
      subject: String(payload.subject ?? ''),
      gradeLevel: String(payload.gradeLevel ?? ''),
      curriculum: String(payload.curriculum ?? 'kurikulum_merdeka'),
      academicYear: String(payload.academicYear ?? '2026/2027'),
      semester: payload.semester ? String(payload.semester) : undefined,
      topic: String(payload.topic ?? ''),
      timeAllocation: payload.timeAllocation ? String(payload.timeAllocation) : undefined,
    };

    const normalizedModel = normalizeModuleOutput(moduleType, structuredOutput, identity);
    const htmlContent = renderNormalizedModelToHtml(normalizedModel);
    const completedAt = new Date().toISOString();
    const durationMs = Date.now() - startTime;

    const docRef = adminDb.collection('documents').doc();
    const versionRef = adminDb.collection('documentVersions').doc();
    const historyRef = adminDb.collection('generationHistory').doc();
    const notifRef = adminDb.collection('notifications').doc();

    const batch = adminDb.batch();

    batch.set(docRef, {
      id: docRef.id,
      ownerId: params.ctx.uid,
      createdBy: params.ctx.uid,
      moduleType,
      category: modDef.category,
      title: normalizedModel.title,
      summary: normalizedModel.summary,
      educationLevel: identity.educationLevel,
      subject: identity.subject,
      gradeLevel: identity.gradeLevel,
      curriculum: identity.curriculum,
      topic: identity.topic,
      language: payload.language === 'en' ? 'en' : 'id',
      structuredContent: structuredOutput,
      normalizedModel,
      htmlContent,
      currentVersion: 1,
      tags: [modDef.shortName, identity.subject, identity.educationLevel.toUpperCase()],
      isFavorite: false,
      exports: {},
      referenceIds,
      status: 'draft',
      createdAt: completedAt,
      updatedAt: completedAt,
      metadata: {
        modelUsed: aiResult.modelUsed,
        jobId: jobRef.id,
      },
    });

    batch.set(versionRef, {
      id: versionRef.id,
      documentId: docRef.id,
      ownerId: params.ctx.uid,
      createdBy: params.ctx.uid,
      versionNumber: 1,
      title: normalizedModel.title,
      htmlContent,
      structuredContent: structuredOutput,
      changeNote: 'Versi awal hasil generasi Gemini AI',
      status: 'active',
      createdAt: completedAt,
      updatedAt: completedAt,
      metadata: { modelUsed: aiResult.modelUsed },
    });

    batch.set(historyRef, {
      id: historyRef.id,
      ownerId: params.ctx.uid,
      createdBy: params.ctx.uid,
      documentId: docRef.id,
      jobId: jobRef.id,
      moduleType,
      category: modDef.category,
      title: normalizedModel.title,
      promptSummary: `${modDef.shortName}: ${identity.subject} — ${identity.topic}`,
      modelUsed: aiResult.modelUsed,
      inputTokens: aiResult.inputTokens,
      outputTokens: aiResult.outputTokens,
      durationMs,
      status: 'success',
      createdAt: completedAt,
      updatedAt: completedAt,
      metadata: {},
    });

    batch.update(jobRef, {
      status: 'completed',
      progress: 100,
      resultDocumentId: docRef.id,
      completedAt,
      updatedAt: completedAt,
    });

    batch.set(notifRef, {
      id: notifRef.id,
      ownerId: params.ctx.uid,
      createdBy: 'system',
      type: 'generation_done',
      title: `${modDef.shortName} selesai dibuat`,
      message: `"${normalizedModel.title}" siap ditinjau, diedit, dan diekspor.`,
      actionUrl: `/documents/${docRef.id}`,
      isRead: false,
      status: 'active',
      createdAt: completedAt,
      updatedAt: completedAt,
      metadata: { documentId: docRef.id },
    });

    await batch.commit();

    await recordGenerationMetrics({
      uid: params.ctx.uid,
      moduleType,
      category: modDef.category,
      tokensUsed: aiResult.inputTokens + aiResult.outputTokens,
      createdDocument: true,
    });

    return {
      documentId: docRef.id,
      jobId: jobRef.id,
      title: normalizedModel.title,
    };
  } catch (err) {
    const failedAt = new Date().toISOString();
    const errorMessage = err instanceof Error ? err.message : 'Gagal menghasilkan dokumen.';

    await Promise.all([
      jobRef.update({
        status: 'failed',
        error: errorMessage,
        completedAt: failedAt,
        updatedAt: failedAt,
      }),
      adminDb.collection('generationHistory').add({
        ownerId: params.ctx.uid,
        createdBy: params.ctx.uid,
        jobId: jobRef.id,
        moduleType,
        category: modDef.category,
        title: `${modDef.shortName} — ${String(payload.topic ?? '')}`,
        promptSummary: `${modDef.shortName}: ${String(payload.subject ?? '')}`,
        modelUsed: 'gemini',
        inputTokens: 0,
        outputTokens: 0,
        durationMs: Date.now() - startTime,
        status: 'failed',
        errorMessage,
        createdAt: failedAt,
        updatedAt: failedAt,
        metadata: {},
      }),
    ]);

    if (err instanceof HttpsError) throw err;
    throw new HttpsError('internal', errorMessage);
  }
}
