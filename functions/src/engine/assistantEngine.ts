import { HttpsError } from 'firebase-functions/v2/https';
import { z } from 'zod';
import {
  aiTextRefineSchema,
  assistantChatSchema,
  regenerateSectionSchema,
  regenerateSingleQuestionSchema,
  renderNormalizedModelToHtml,
  type DocumentSection,
  type TeachingDocument,
  type UploadedReference,
} from '@edudoc/shared';
import { adminDb } from '../config/firebase.js';
import type { AuthenticatedContext } from '../middleware/security.js';
import { enforceRateLimitAndQuota, recordGenerationMetrics } from '../middleware/security.js';
import { getAIConfigForModule } from '../ai/configService.js';
import { createAIProvider } from '../ai/geminiProvider.js';

export async function runTeachingAssistantChat(params: {
  ctx: AuthenticatedContext;
  rawInput: unknown;
  geminiApiKey: string;
}): Promise<{ reply: string; suggestedActions: string[] }> {
  const parsed = assistantChatSchema.safeParse(params.rawInput);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.message);
  }

  await enforceRateLimitAndQuota(params.ctx);

  const { messages, context, language } = parsed.data;
  let refContext = '';
  if (context?.referenceIds && context.referenceIds.length > 0) {
    for (const id of context.referenceIds) {
      const snap = await adminDb.collection('uploadedReferences').doc(id).get();
      if (snap.exists) {
        const refData = snap.data() as UploadedReference;
        if (refData.ownerId === params.ctx.uid && refData.status === 'ready') {
          refContext += `\n[Referensi ${refData.fileName}]: ${refData.summary}\n${refData.extractedText.slice(0, 2500)}`;
        }
      }
    }
  }

  const systemInstruction = [
    'Anda adalah EduDoc AI Teaching Assistant — asisten pedagogis profesional untuk guru, dosen, dan instruktur di Indonesia.',
    `Jawab menggunakan ${language === 'en' ? 'English' : 'Bahasa Indonesia'} yang praktis, terstruktur, empatik, dan langsung dapat diterapkan di kelas.`,
    'BATASAN & INTEGRITAS AKADEMIK WAJIB:',
    '1. DILARANG mengklaim bahwa suatu dokumen, nomor peraturan, Permendikbudristek, atau regulasi pendidikan tertentu adalah resmi/berlaku kecuali secara eksplisit tercantum dalam dokumen referensi yang diunggah pengguna.',
    '2. Jika informasi yang tersedia tidak cukup untuk menjawab secara akurat atau membutuhkan verifikasi dokumen resmi, NYATAKAN KETERBATASAN Anda secara jujur dan sarankan pendidik memeriksa referensi resmi atau mengunggah dokumen acuan.',
    context?.educationLevel ? `Jenjang: ${context.educationLevel.toUpperCase()}` : '',
    context?.subject ? `Mata Pelajaran: ${context.subject}` : '',
    context?.gradeLevel ? `Kelas/Semester: ${context.gradeLevel}` : '',
    context?.curriculum ? `Kurikulum: ${context.curriculum}` : '',
    refContext ? `Konteks Dokumen Referensi Terunggah:\n${refContext}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const aiConfig = await getAIConfigForModule('teaching-assistant');
  const provider = createAIProvider(params.geminiApiKey);
  const res = await provider.chat({
    systemInstruction,
    messages,
    config: aiConfig,
  });

  await recordGenerationMetrics({
    uid: params.ctx.uid,
    moduleType: 'teaching-assistant',
    category: 'asisten_ai',
    tokensUsed: res.inputTokens + res.outputTokens,
    createdDocument: false,
  });

  return {
    reply: res.text,
    suggestedActions: [
      'Buatkan Modul Ajar dari topik ini',
      'Susun 5 soal HOTS terkait materi ini',
      'Rancang rubrik penilaian untuk aktivitas ini',
    ],
  };
}

const REFINE_INSTRUCTIONS: Record<string, string> = {
  improve_writing: 'Tingkatkan kualitas penulisan teks berikut agar lebih mengalir, tajam, pedagogis, dan profesional tanpa mengubah makna inti.',
  rewrite: 'Tulis ulang paragraf berikut dengan struktur kalimat yang lebih jelas dan efektif.',
  summarize: 'Ringkas teks berikut menjadi poin-poin inti yang padat dan mudah dipahami.',
  expand: 'Perluas dan perdalam penjelasan teks berikut dengan elaborasi konsep dan contoh kontekstual pembelajaran.',
  fix_grammar: 'Perbaiki tata bahasa, ejaan (EYD V), tanda baca, dan diksi baku Bahasa Indonesia pada teks berikut.',
  simplify: 'Sederhanakan bahasa teks berikut agar lebih mudah dipahami oleh peserta didik sesuai usianya.',
  formalize: 'Ubah gaya bahasa teks berikut menjadi bahasa akademis dan formal untuk dokumen resmi pendidikan.',
  continue_writing: 'Lanjutkan penulisan teks berikut secara koheren dan selaras dengan gaya serta topik paragraf sebelumnya.',
  create_questions: 'Berdasarkan teks berikut, buat 3 pertanyaan pemantik atau latihan pemahaman singkat beserta kunci jawabannya.',
};

export async function runRefineDocumentText(params: {
  ctx: AuthenticatedContext;
  rawInput: unknown;
  geminiApiKey: string;
}): Promise<{ refinedText: string }> {
  const parsed = aiTextRefineSchema.safeParse(params.rawInput);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.message);
  }

  await enforceRateLimitAndQuota(params.ctx);

  const { selectedText, action, customInstruction, language } = parsed.data;
  const aiConfig = await getAIConfigForModule('smart-editor');
  const provider = createAIProvider(params.geminiApiKey);

  const instruction = customInstruction?.trim() || REFINE_INSTRUCTIONS[action] || REFINE_INSTRUCTIONS.rewrite;

  const res = await provider.generateText({
    systemInstruction: `Anda adalah editor dokumen pendidikan profesional. Gunakan ${language === 'en' ? 'English' : 'Bahasa Indonesia'}. Kembalikan langsung teks hasil penyuntingan dalam format bersih tanpa pembuka/penutup basa-basi.`,
    prompt: `Instruksi: ${instruction}\n\nTeks asli:\n${selectedText}`,
    config: { ...aiConfig, temperature: 0.45, maxOutputTokens: 3072 },
  });

  await recordGenerationMetrics({
    uid: params.ctx.uid,
    moduleType: 'smart-editor',
    category: 'manajemen',
    tokensUsed: res.inputTokens + res.outputTokens,
    createdDocument: false,
  });

  return { refinedText: res.text.trim() };
}

const regeneratedSectionOutputSchema = z.object({
  heading: z.string().min(1),
  paragraphs: z.array(z.string()).optional(),
  bullets: z.array(z.string()).optional(),
  numberedList: z.array(z.string()).optional(),
  table: z
    .object({
      caption: z.string().optional(),
      headers: z.array(z.string()),
      rows: z.array(z.array(z.string())),
    })
    .optional(),
  callout: z
    .object({
      title: z.string(),
      content: z.string(),
      tone: z.enum(['info', 'tip', 'warning']).optional(),
    })
    .optional(),
});

export async function runRegenerateDocumentSection(params: {
  ctx: AuthenticatedContext;
  rawInput: unknown;
  geminiApiKey: string;
}): Promise<{ htmlContent: string; currentVersion: number; section: DocumentSection }> {
  const parsed = regenerateSectionSchema.safeParse(params.rawInput);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.message);
  }

  await enforceRateLimitAndQuota(params.ctx);

  const { documentId, sectionId, customInstruction } = parsed.data;
  const docRef = adminDb.collection('documents').doc(documentId);
  const snap = await docRef.get();
  if (!snap.exists) {
    throw new HttpsError('not-found', 'Dokumen tidak ditemukan.');
  }

  const docData = snap.data() as TeachingDocument;
  // STRICT PRIVACY: Only the document owner may modify their private document
  if (docData.ownerId !== params.ctx.uid) {
    throw new HttpsError('permission-denied', 'Anda tidak memiliki akses ke dokumen ini.');
  }

  const sections = docData.normalizedModel?.sections ?? [];
  const targetIdx = sections.findIndex((s) => s.id === sectionId);
  if (targetIdx === -1) {
    throw new HttpsError('not-found', 'Bagian dokumen tidak ditemukan.');
  }

  const currentSection = sections[targetIdx]!;
  const aiConfig = await getAIConfigForModule(docData.moduleType);
  const provider = createAIProvider(params.geminiApiKey);

  const res = await provider.generateStructuredJson({
    systemInstruction: [
      'Anda adalah pakar penyusunan dokumen pembelajaran (Modul Ajar, RPP, LKPD, Asesmen).',
      'Regenerasi HANYA satu bagian dokumen berikut agar lebih berkualitas, kontekstual, dan selaras dengan identitas dokumen.',
      'Kembalikan HANYA JSON valid dengan struktur: {"heading": "string", "paragraphs"?: ["string"], "bullets"?: ["string"], "numberedList"?: ["string"], "table"?: {"headers": ["string"], "rows": [["string"]]}, "callout"?: {"title": "string", "content": "string", "tone": "info|tip|warning"}}.',
    ].join('\n\n'),
    prompt: [
      `Judul Dokumen: ${docData.title}`,
      `Modul: ${docData.moduleType} | Mapel: ${docData.subject} | Kelas: ${docData.gradeLevel} | Kurikulum: ${docData.curriculum}`,
      `Bagian saat ini (JSON):\n${JSON.stringify(currentSection, null, 2)}`,
      customInstruction ? `Instruksi penyesuaian dari guru: ${customInstruction}` : 'Perkaya dan tingkatkan kualitas pedagogis bagian ini.',
    ].join('\n\n'),
    config: { ...aiConfig, temperature: 0.55, maxOutputTokens: 3072 },
  });

  const cleaned = res.text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();
  const checked = regeneratedSectionOutputSchema.safeParse(JSON.parse(cleaned));
  if (!checked.success) {
    throw new HttpsError('internal', `Hasil regenerasi bagian tidak valid: ${checked.error.message}`);
  }

  const updatedSection: DocumentSection = {
    id: currentSection.id,
    level: currentSection.level,
    ...checked.data,
  };

  const nextSections = [...sections];
  nextSections[targetIdx] = updatedSection;

  const updatedModel = {
    ...docData.normalizedModel,
    sections: nextSections,
  };
  const nextHtml = renderNormalizedModelToHtml(updatedModel);
  const nextVersion = (docData.currentVersion || 1) + 1;
  const now = new Date().toISOString();

  await Promise.all([
    docRef.update({
      normalizedModel: updatedModel,
      htmlContent: nextHtml,
      currentVersion: nextVersion,
      updatedAt: now,
    }),
    adminDb.collection('documentVersions').add({
      documentId,
      ownerId: params.ctx.uid,
      createdBy: params.ctx.uid,
      versionNumber: nextVersion,
      title: docData.title,
      htmlContent: nextHtml,
      structuredContent: docData.structuredContent ?? {},
      changeNote: `Regenerasi AI pada bagian "${updatedSection.heading}"`,
      status: 'active',
      createdAt: now,
      updatedAt: now,
      metadata: { regeneratedSectionId: sectionId },
    }),
  ]);

  await recordGenerationMetrics({
    uid: params.ctx.uid,
    moduleType: docData.moduleType,
    category: docData.category,
    tokensUsed: res.inputTokens + res.outputTokens,
    createdDocument: false,
  });

  return {
    htmlContent: nextHtml,
    currentVersion: nextVersion,
    section: updatedSection,
  };
}

const singleQuestionOutputSchema = z.object({
  stimulus: z.string().optional().default(''),
  questionText: z.string().min(5),
  options: z.array(z.string()).default([]),
  answerKey: z.string().min(1),
  explanation: z.string().min(5),
  competency: z.string().min(2),
  indicator: z.string().min(2),
  score: z.number().min(1).max(100).default(10),
});

export async function runRegenerateSingleQuestion(params: {
  ctx: AuthenticatedContext;
  rawInput: unknown;
  geminiApiKey: string;
}) {
  const parsed = regenerateSingleQuestionSchema.safeParse(params.rawInput);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.message);
  }

  await enforceRateLimitAndQuota(params.ctx);

  const input = parsed.data;
  const aiConfig = await getAIConfigForModule('question-bank');
  const provider = createAIProvider(params.geminiApiKey);

  const res = await provider.generateStructuredJson({
    systemInstruction: [
      'Anda adalah ahli evaluasi pendidikan & penyusun soal terstandar.',
      'Buat SATU butir soal pengganti yang baru, akurat, bebas ambiguitas, dan terverifikasi kunci jawabannya.',
      'Kembalikan HANYA JSON valid: {"stimulus": "string (kosong jika tidak perlu)", "questionText": "string", "options": ["A. ...", "B. ...", "C. ...", "D. ..."], "answerKey": "string", "explanation": "string", "competency": "string", "indicator": "string", "score": number}.',
    ].join('\n\n'),
    prompt: [
      `Mata Pelajaran: ${input.subject} | Kelas: ${input.gradeLevel} | Topik: ${input.topic}`,
      `Tipe Soal: ${input.questionType} | Kesulitan: ${input.difficulty} | Level Bloom: ${input.bloomLevel}`,
      `Soal sebelumnya (buat versi baru yang berbeda namun setara): ${input.currentQuestion}`,
      input.customInstruction ? `Instruksi tambahan guru: ${input.customInstruction}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    config: { ...aiConfig, temperature: 0.65, maxOutputTokens: 2048 },
  });

  const cleaned = res.text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();
  const checked = singleQuestionOutputSchema.safeParse(JSON.parse(cleaned));
  if (!checked.success) {
    throw new HttpsError('internal', `Output soal AI tidak valid: ${checked.error.message}`);
  }

  await recordGenerationMetrics({
    uid: params.ctx.uid,
    moduleType: 'question-bank',
    category: 'asesmen',
    tokensUsed: res.inputTokens + res.outputTokens,
    createdDocument: false,
  });

  return checked.data;
}
