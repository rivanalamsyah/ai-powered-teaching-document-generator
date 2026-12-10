import { z } from 'zod';
import { educationIdentityInputSchema } from '../common.js';

// 4. AI LKPD Generator
export const LKPD_TYPES = [
  'eksperimen',
  'diskusi',
  'observasi',
  'pemecahan_masalah',
  'proyek',
  'latihan_mandiri',
] as const;

export const LKPD_DIFFICULTIES = ['dasar', 'menengah', 'tantangan_hots'] as const;

export const LKPD_AGE_TONES = [
  'anak_sd',
  'remaja_smp',
  'remaja_sma_smk',
  'mahasiswa_dewasa',
] as const;

export const lkpdInputSchema = educationIdentityInputSchema.extend({
  tujuanPembelajaranInput: z.string().trim().max(800).optional().default(''),
  lkpdType: z.enum(LKPD_TYPES).default('observasi'),
  difficultyLevel: z.enum(LKPD_DIFFICULTIES).default('menengah'),
  ageLanguageAdaptation: z.enum(LKPD_AGE_TONES).default('remaja_sma_smk'),
  workMode: z.enum(['individu', 'berpasangan', 'kelompok']).default('kelompok'),
  activityCount: z.coerce.number().int().min(1).max(6).default(3),
  includeObservationTable: z.boolean().default(true),
  includeAnswerSpaces: z.boolean().default(true),
});
export type LkpdInput = z.infer<typeof lkpdInputSchema>;

export const lkpdOutputSchema = z.object({
  title: z.string(),
  summary: z.string(),
  petunjukBelajar: z.array(z.string()),
  tujuanPembelajaran: z.array(z.string()),
  informasiPendukung: z.string(),
  alatDanBahan: z.array(z.string()),
  aktivitas: z.array(
    z.object({
      judulAktivitas: z.string(),
      instruksi: z.string(),
      langkahKerja: z.array(z.string()),
      pertanyaanPanduan: z.array(z.string()),
    }),
  ),
  tabelPengamatan: z
    .object({
      judulTabel: z.string(),
      kolom: z.array(z.string()),
      barisContoh: z.array(z.array(z.string())),
    })
    .optional(),
  pertanyaanAnalisis: z.array(z.string()),
  ruangJawabanPrompt: z.array(z.string()).optional(),
  kesimpulanPrompt: z.string(),
  refleksiDiri: z.array(z.string()),
  kriteriaPenilaian: z
    .array(
      z.object({
        aspek: z.string(),
        indikator: z.string(),
        skorMaksimal: z.number(),
      }),
    )
    .optional(),
});
export type LkpdOutput = z.infer<typeof lkpdOutputSchema>;

// 5. AI Teaching Materials Generator
export const TEACHING_MATERIAL_FORMATS = [
  'materi_lengkap',
  'ringkasan_materi',
  'handout',
  'modul_mandiri',
  'catatan_guru',
  'panduan_mengajar',
  'glosarium',
  'studi_kasus',
  'contoh_soal_pembahasan',
] as const;

export const teachingMaterialsInputSchema = educationIdentityInputSchema.extend({
  tujuanPembelajaranInput: z.string().trim().max(800).optional().default(''),
  materialFormat: z.enum(TEACHING_MATERIAL_FORMATS).default('materi_lengkap'),
  depthLevel: z.enum(['pengantar', 'menengah', 'mendalam']).default('menengah'),
  writingStyle: z
    .enum(['komunikatif_ramah', 'akademis_formal', 'praktis_aplikatif', 'naratif_menarik'])
    .default('komunikatif_ramah'),
  materialLength: z.enum(['ringkas', 'sedang', 'komprehensif']).default('sedang'),
  sectionCount: z.coerce.number().int().min(2).max(8).default(4),
  additionalReferencesText: z.string().trim().max(1000).optional().default(''),
  includeCaseStudy: z.boolean().default(true),
  includePracticeExercises: z.boolean().default(true),
});
export type TeachingMaterialsInput = z.infer<typeof teachingMaterialsInputSchema>;

export const teachingMaterialsOutputSchema = z.object({
  title: z.string(),
  summary: z.string(),
  pendahuluan: z.string(),
  petaKonsep: z.array(z.string()),
  babMateri: z.array(
    z.object({
      judulBab: z.string(),
      subBab: z.array(z.string()).optional(),
      uraian: z.string(),
      poinPenting: z.array(z.string()),
      contohKontekstual: z.string(),
    }),
  ),
  tabelRingkas: z
    .object({
      judul: z.string(),
      kolom: z.array(z.string()),
      baris: z.array(z.array(z.string())),
    })
    .optional(),
  rekomendasiVisual: z
    .array(
      z.object({
        jenisVisual: z.string(),
        deskripsi: z.string(),
        penempatan: z.string(),
      }),
    )
    .optional(),
  studiKasus: z
    .object({
      judul: z.string(),
      skenario: z.string(),
      pertanyaanDiskusi: z.array(z.string()),
    })
    .optional(),
  contohSoalDanPembahasan: z
    .array(
      z.object({
        nomor: z.number(),
        soal: z.string(),
        pembahasan: z.string(),
        jawabanAkhir: z.string(),
      }),
    )
    .optional(),
  glosarium: z.array(z.object({ istilah: z.string(), penjelasan: z.string() })),
  latihanMandiri: z.array(
    z.object({
      nomor: z.number(),
      pertanyaan: z.string(),
      kunciSingkat: z.string(),
    }),
  ),
  rangkuman: z.array(z.string()),
  referensi: z.array(z.string()),
});
export type TeachingMaterialsOutput = z.infer<typeof teachingMaterialsOutputSchema>;
