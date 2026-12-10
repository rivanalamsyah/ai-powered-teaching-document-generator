import { z } from 'zod';
import { educationIdentityInputSchema } from '../common.js';

// 1. AI Lesson Planner
export const lessonPlannerInputSchema = educationIdentityInputSchema.extend({
  teachingModel: z.string().trim().min(2).max(120).default('Problem Based Learning (PBL)'),
  learningObjectivesCount: z.coerce.number().int().min(1).max(8).default(3),
  studentCharacteristics: z.string().trim().max(500).default('Siswa reguler dengan gaya belajar beragam (visual, auditori, kinestetik)'),
  includeDifferentiation: z.boolean().default(true),
  includeIceBreaker: z.boolean().default(true),
});
export type LessonPlannerInput = z.infer<typeof lessonPlannerInputSchema>;

export const lessonPlannerOutputSchema = z.object({
  title: z.string(),
  summary: z.string(),
  learningObjectives: z.array(z.string()).min(1),
  prerequisiteKnowledge: z.array(z.string()),
  materialsAndMedia: z.array(z.string()),
  iceBreaker: z.string().optional(),
  stages: z.array(
    z.object({
      phase: z.string(),
      durationMinutes: z.number(),
      teacherActivities: z.array(z.string()),
      studentActivities: z.array(z.string()),
    }),
  ),
  differentiation: z.object({
    content: z.string(),
    process: z.string(),
    product: z.string(),
  }),
  formativeCheck: z.array(z.string()),
  reflectionQuestions: z.array(z.string()),
});
export type LessonPlannerOutput = z.infer<typeof lessonPlannerOutputSchema>;

// 2. AI Modul Ajar Generator (Kurikulum Merdeka & Configurable School Templates)
export const MODUL_AJAR_TEMPLATES = [
  'standar_kemendikbud',
  'ringkas_praktis',
  'lengkap_berdiferensiasi',
  'smk_tefa',
  'kustom_sekolah',
] as const;

export const modulAjarInputSchema = educationIdentityInputSchema.extend({
  templateFormat: z.enum(MODUL_AJAR_TEMPLATES).default('standar_kemendikbud'),
  fase: z.string().trim().min(1).max(40).default('Fase E'),
  elemenCP: z.string().trim().min(2, 'Capaian Pembelajaran / Elemen CP wajib diisi').max(1000),
  tujuanPembelajaranInput: z.string().trim().max(1000).optional().default(''),
  profilPelajarPancasila: z
    .array(z.string())
    .min(1)
    .default(['Bernalar Kritis', 'Gotong Royong', 'Kreatif']),
  metodePembelajaran: z.string().trim().max(250).default('Diskusi kelompok, tanya jawab, presentasi'),
  modelPembelajaran: z.string().trim().min(2).max(120).default('Discovery Learning'),
  jumlahPertemuan: z.coerce.number().int().min(1).max(6).default(2),
  targetPesertaDidik: z.string().trim().max(400).default('Peserta didik reguler/tipikal dengan gaya belajar beragam'),
  kebutuhanKhusus: z.string().trim().max(600).optional().default(''),
});
export type ModulAjarInput = z.infer<typeof modulAjarInputSchema>;

export const modulAjarOutputSchema = z.object({
  title: z.string(),
  summary: z.string(),
  kompetensiAwal: z.array(z.string()),
  profilPelajarPancasila: z.array(
    z.object({
      dimensi: z.string(),
      implementasi: z.string(),
    }),
  ),
  saranaPrasarana: z.array(z.string()),
  targetPesertaDidik: z.string().optional(),
  modelPembelajaran: z.string().optional(),
  capaianPembelajaran: z.string(),
  tujuanPembelajaran: z.array(z.string()),
  pemahamanBermakna: z.array(z.string()),
  pertanyaanPemantik: z.array(z.string()),
  persiapanPembelajaran: z.array(z.string()),
  kegiatanPembelajaran: z.array(
    z.object({
      pertemuanKe: z.number(),
      durasi: z.string(),
      pendahuluan: z.array(z.string()),
      kegiatanInti: z.array(z.string()),
      penutup: z.array(z.string()),
    }),
  ),
  asesmen: z.object({
    diagnostik: z.string(),
    formatif: z.string(),
    sumatif: z.string(),
  }),
  pengayaanDanRemedial: z.object({
    pengayaan: z.string(),
    remedial: z.string(),
  }),
  refleksi: z.object({
    guru: z.array(z.string()),
    pesertaDidik: z.array(z.string()),
  }),
  lampiran: z
    .object({
      lembarKerjaRingkas: z.string().optional(),
      bahanBacaanRingkas: z.string().optional(),
    })
    .optional(),
  glosarium: z.array(z.object({ istilah: z.string(), definisi: z.string() })),
  daftarPustaka: z.array(z.string()),
});
export type ModulAjarOutput = z.infer<typeof modulAjarOutputSchema>;

// 3. AI RPP Generator (Dedicated RPP Templates & Evaluation Instruments)
export const RPP_TEMPLATES = [
  'rpp_1_lembar',
  'rpp_lengkap_k13',
  'rpp_merdeka_adaptif',
  'rpp_praktikum_smk',
  'rps_pertemuan_pt',
] as const;

export const rppInputSchema = educationIdentityInputSchema.extend({
  templateRpp: z.enum(RPP_TEMPLATES).default('rpp_lengkap_k13'),
  kompetensiDasar: z.string().trim().min(3, 'Kompetensi Dasar / Capaian wajib diisi').max(600),
  tujuanPembelajaranInput: z.string().trim().max(800).optional().default(''),
  pendekatanPembelajaran: z.string().trim().max(120).default('Saintifik (5M)'),
  metodePembelajaran: z.string().trim().max(250).default('Diskusi kelompok, tanya jawab, penugasan'),
  mediaPembelajaran: z.string().trim().max(300).default('Slide presentasi, papan tulis, LKPD, video kontekstual'),
  jumlahPertemuan: z.coerce.number().int().min(1).max(6).default(1),
});
export type RppInput = z.infer<typeof rppInputSchema>;

export const rppOutputSchema = z.object({
  title: z.string(),
  summary: z.string(),
  kompetensiInti: z.array(z.string()),
  kompetensiDasar: z.array(z.string()),
  indikatorPencapaian: z.array(z.string()),
  tujuanPembelajaran: z.array(z.string()),
  materiPembelajaran: z.object({
    fakta: z.array(z.string()),
    konsep: z.array(z.string()),
    prinsip: z.array(z.string()),
    prosedur: z.array(z.string()),
  }),
  pendekatanDanMetode: z.object({
    pendekatan: z.string(),
    model: z.string(),
    metode: z.array(z.string()),
    mediaDanSumber: z.array(z.string()),
  }),
  langkahPembelajaran: z.array(
    z.object({
      tahap: z.string(),
      alokasiWaktu: z.string(),
      deskripsiKegiatan: z.array(z.string()),
    }),
  ),
  penilaian: z.object({
    sikap: z.string(),
    pengetahuan: z.string(),
    keterampilan: z.string(),
  }),
  instrumenPenilaian: z
    .array(
      z.object({
        aspek: z.string(),
        teknik: z.string(),
        bentukInstrumen: z.string(),
        contohButirAtauRubrik: z.string(),
      }),
    )
    .optional(),
  refleksi: z
    .object({
      guru: z.array(z.string()),
      pesertaDidik: z.array(z.string()),
    })
    .optional(),
});
export type RppOutput = z.infer<typeof rppOutputSchema>;
