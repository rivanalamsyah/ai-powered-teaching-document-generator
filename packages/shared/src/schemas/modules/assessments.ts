import { z } from 'zod';
import {
  BLOOM_LEVELS,
  DIFFICULTY_LEVELS,
  HOTS_BLOOM_LEVELS,
  QUESTION_TYPES,
} from '../../constants/education.js';
import { educationIdentityInputSchema } from '../common.js';

// 6. AI Assessment Generator
export const assessmentInputSchema = educationIdentityInputSchema.extend({
  assessmentType: z.enum(['diagnostik', 'formatif', 'sumatif']).default('sumatif'),
  questionTypes: z.array(z.enum(QUESTION_TYPES)).min(1).default(['pilihan_ganda', 'uraian']),
  totalQuestions: z.coerce.number().int().min(3).max(40).default(10),
  includeBlueprint: z.boolean().default(true),
  includeScoringGuide: z.boolean().default(true),
});
export type AssessmentInput = z.infer<typeof assessmentInputSchema>;

export const assessmentOutputSchema = z.object({
  title: z.string(),
  summary: z.string(),
  tujuanAsesmen: z.string(),
  petunjukUmum: z.array(z.string()),
  kisiKisi: z.array(
    z.object({
      nomor: z.number(),
      kompetensi: z.string(),
      materiPokok: z.string(),
      indikatorSoal: z.string(),
      levelKognitif: z.enum(BLOOM_LEVELS),
      bentukSoal: z.string(),
      bobotSkor: z.number(),
    }),
  ),
  butirSoal: z.array(
    z.object({
      nomor: z.number(),
      tipe: z.string(),
      pertanyaan: z.string(),
      pilihan: z.array(z.string()).optional(),
      kunciJawaban: z.string(),
      pembahasan: z.string(),
      skorMaksimal: z.number(),
    }),
  ),
  pedomanPenskoran: z.string(),
});
export type AssessmentOutput = z.infer<typeof assessmentOutputSchema>;

// 7. AI Question Bank Generator
export const questionBankInputSchema = educationIdentityInputSchema.extend({
  questionTypes: z.array(z.enum(QUESTION_TYPES)).min(1).default(['pilihan_ganda', 'isian_singkat', 'uraian']),
  easyCount: z.coerce.number().int().min(0).max(20).default(4),
  mediumCount: z.coerce.number().int().min(0).max(20).default(4),
  hardCount: z.coerce.number().int().min(0).max(20).default(2),
  includeExplanations: z.boolean().default(true),
});
export type QuestionBankInput = z.infer<typeof questionBankInputSchema>;

export const questionBankOutputSchema = z.object({
  title: z.string(),
  summary: z.string(),
  distribusiRingkas: z.string(),
  daftarSoal: z.array(
    z.object({
      kodeSoal: z.string(),
      subTopik: z.string(),
      tipe: z.string(),
      tingkatKesulitan: z.enum(DIFFICULTY_LEVELS),
      levelBloom: z.enum(BLOOM_LEVELS),
      pertanyaan: z.string(),
      pilihan: z.array(z.string()).optional(),
      kunciJawaban: z.string(),
      pembahasan: z.string(),
      skor: z.number(),
    }),
  ),
});
export type QuestionBankOutput = z.infer<typeof questionBankOutputSchema>;

// 8. AI Quiz Generator
export const quizInputSchema = educationIdentityInputSchema.extend({
  quizFormat: z.enum(['pilihan_ganda', 'benar_salah', 'campuran']).default('pilihan_ganda'),
  questionCount: z.coerce.number().int().min(3).max(30).default(10),
  durationMinutes: z.coerce.number().int().min(5).max(120).default(20),
  passingScore: z.coerce.number().int().min(50).max(100).default(75),
});
export type QuizInput = z.infer<typeof quizInputSchema>;

export const quizOutputSchema = z.object({
  title: z.string(),
  summary: z.string(),
  durasiMenit: z.number(),
  nilaiKelulusan: z.number(),
  petunjukKuis: z.array(z.string()),
  pertanyaan: z.array(
    z.object({
      nomor: z.number(),
      tipe: z.string(),
      soal: z.string(),
      pilihan: z.array(z.string()).optional(),
      jawabanBenar: z.string(),
      penjelasanSingkat: z.string(),
      poin: z.number(),
    }),
  ),
  interpretasiSkor: z.array(
    z.object({
      rentang: z.string(),
      kategori: z.string(),
      umpanBalik: z.string(),
    }),
  ),
});
export type QuizOutput = z.infer<typeof quizOutputSchema>;

// 9. AI HOTS Question Generator
export const hotsQuestionsInputSchema = educationIdentityInputSchema.extend({
  bloomTargets: z.array(z.enum(HOTS_BLOOM_LEVELS)).min(1).default(['C4', 'C5', 'C6']),
  stimulusType: z
    .enum(['studi_kasus', 'data_dan_tabel', 'fenomena_sehari_hari', 'artikel_kontekstual'])
    .default('studi_kasus'),
  questionFormat: z.enum(['pilihan_ganda', 'uraian', 'campuran']).default('campuran'),
  questionCount: z.coerce.number().int().min(2).max(15).default(5),
});
export type HotsQuestionsInput = z.infer<typeof hotsQuestionsInputSchema>;

export const hotsQuestionsOutputSchema = z.object({
  title: z.string(),
  summary: z.string(),
  pengantarHots: z.string(),
  paketSoal: z.array(
    z.object({
      nomor: z.number(),
      levelBloom: z.enum(HOTS_BLOOM_LEVELS),
      indikatorHots: z.string(),
      stimulus: z.string(),
      tipe: z.string(),
      pertanyaan: z.string(),
      pilihan: z.array(z.string()).optional(),
      kunciJawaban: z.string(),
      rubrikPenskoran: z.array(
        z.object({
          skor: z.number(),
          kriteria: z.string(),
        }),
      ),
      analisisKognitif: z.string(),
    }),
  ),
});
export type HotsQuestionsOutput = z.infer<typeof hotsQuestionsOutputSchema>;

// 10. AI Rubric Generator
export const rubricInputSchema = educationIdentityInputSchema.extend({
  rubricType: z.enum(['analitik', 'holistik']).default('analitik'),
  performanceTask: z.string().trim().min(5, 'Deskripsi tugas/proyek wajib diisi').max(500),
  scaleLevels: z.coerce.number().int().min(3).max(5).default(4),
  criteriaCount: z.coerce.number().int().min(2).max(8).default(4),
});
export type RubricInput = z.infer<typeof rubricInputSchema>;

export const rubricOutputSchema = z.object({
  title: z.string(),
  summary: z.string(),
  tipeRubrik: z.enum(['analitik', 'holistik']),
  deskripsiTugas: z.string(),
  skalaPenilaian: z.array(
    z.object({
      level: z.number(),
      label: z.string(),
      rentangSkor: z.string(),
    }),
  ),
  kriteria: z.array(
    z.object({
      namaKriteria: z.string(),
      bobotPersen: z.number(),
      deskriptor: z.array(
        z.object({
          level: z.number(),
          label: z.string(),
          deskripsi: z.string(),
        }),
      ),
    }),
  ),
  pedomanKonversiNilai: z.string(),
  catatanPenilai: z.array(z.string()),
});
export type RubricOutput = z.infer<typeof rubricOutputSchema>;
