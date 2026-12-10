import { z } from 'zod';
import { educationIdentityInputSchema } from '../common.js';

// 4. AI LKPD Generator
export const lkpdInputSchema = educationIdentityInputSchema.extend({
  lkpdType: z.enum(['eksperimen', 'eksplorasi', 'latihan_terbimbing', 'proyek']).default('eksplorasi'),
  workMode: z.enum(['individu', 'berpasangan', 'kelompok']).default('kelompok'),
  activityCount: z.coerce.number().int().min(1).max(6).default(3),
  includeObservationTable: z.boolean().default(true),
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
  kesimpulanPrompt: z.string(),
  refleksiDiri: z.array(z.string()),
});
export type LkpdOutput = z.infer<typeof lkpdOutputSchema>;

// 5. AI Teaching Materials Generator
export const teachingMaterialsInputSchema = educationIdentityInputSchema.extend({
  materialFormat: z.enum(['handout', 'modul_bacaan', 'ringkasan_materi', 'slide_presentasi']).default('handout'),
  depthLevel: z.enum(['pengantar', 'menengah', 'mendalam']).default('menengah'),
  sectionCount: z.coerce.number().int().min(2).max(8).default(4),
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
      uraian: z.string(),
      poinPenting: z.array(z.string()),
      contohKontekstual: z.string(),
    }),
  ),
  studiKasus: z
    .object({
      judul: z.string(),
      skenario: z.string(),
      pertanyaanDiskusi: z.array(z.string()),
    })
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
