import { HttpsError } from 'firebase-functions/v2/https';
import { aiTextRefineSchema, assistantChatSchema, type UploadedReference } from '@edudoc/shared';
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
    context?.educationLevel ? `Jenjang: ${context.educationLevel.toUpperCase()}` : '',
    context?.subject ? `Mata Pelajaran: ${context.subject}` : '',
    context?.gradeLevel ? `Kelas/Semester: ${context.gradeLevel}` : '',
    context?.curriculum ? `Kurikulum: ${context.curriculum}` : '',
    refContext ? `Konteks Dokumen Referensi:\n${refContext}` : '',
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
  rewrite: 'Tulis ulang teks berikut agar lebih jelas, terstruktur, dan mudah dipahami tanpa mengubah makna inti.',
  expand: 'Perluas dan perdalam penjelasan teks berikut dengan contoh kontekstual yang relevan untuk pembelajaran.',
  simplify: 'Sederhanakan bahasa teks berikut agar lebih mudah dipahami oleh peserta didik.',
  formalize: 'Ubah gaya bahasa teks berikut menjadi bahasa akademis dan formal yang sesuai untuk dokumen resmi pendidikan.',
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
