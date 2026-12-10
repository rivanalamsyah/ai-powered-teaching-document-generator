import { z } from 'zod';
import { educationIdentityInputSchema } from '../common.js';

// 11. AI Academic Planner
export const academicPlannerInputSchema = educationIdentityInputSchema.extend({
  hoursPerWeek: z.coerce.number().int().min(1).max(24).default(4),
  effectiveWeeksGanjil: z.coerce.number().int().min(10).max(26).default(18),
  effectiveWeeksGenap: z.coerce.number().int().min(10).max(26).default(16),
  learningDays: z.array(z.string()).min(1).default(['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat']),
  holidayCalendar: z.string().trim().max(800).default('Libur Semester, Hari Raya Idul Fitri, Libur Nasional, Ujian Sekolah'),
  specialAgendas: z.string().trim().max(600).default('PTS, PAS, PAT, Proyek P5, Libur Hari Besar'),
});
export type AcademicPlannerInput = z.infer<typeof academicPlannerInputSchema>;

export const academicPlannerOutputSchema = z.object({
  title: z.string(),
  summary: z.string(),
  totalJamEfektifTahunan: z.number(),
  rincianBulanan: z.array(
    z.object({
      bulan: z.string(),
      semester: z.string(),
      jumlahPekan: z.number(),
      pekanTidakEfektif: z.number(),
      pekanEfektif: z.number(),
      jamPelajaran: z.number(),
      keterangan: z.string(),
    }),
  ),
  agendaEvaluasi: z.array(
    z.object({
      kegiatan: z.string(),
      perkiraanWaktu: z.string(),
      catatan: z.string(),
    }),
  ),
  rekomendasiStrategi: z.array(z.string()),
});
export type AcademicPlannerOutput = z.infer<typeof academicPlannerOutputSchema>;

// 12. AI Prota & Promes Generator
export const protaPromesInputSchema = educationIdentityInputSchema.extend({
  hoursPerWeek: z.coerce.number().int().min(1).max(20).default(4),
  effectiveWeeksGanjil: z.coerce.number().int().min(10).max(24).default(18),
  effectiveWeeksGenap: z.coerce.number().int().min(10).max(24).default(16),
  mainTopicsList: z
    .string()
    .trim()
    .min(5, 'Masukkan daftar topik/bab utama sepanjang tahun')
    .max(1500),
  includeP5Allocation: z.boolean().default(true),
});
export type ProtaPromesInput = z.infer<typeof protaPromesInputSchema>;

export const protaPromesOutputSchema = z.object({
  title: z.string(),
  summary: z.string(),
  programTahunan: z.array(
    z.object({
      nomor: z.number(),
      semester: z.string(),
      unitAtauBab: z.string(),
      tujuanPembelajaran: z.string(),
      alokasiJP: z.number(),
      keterangan: z.string(),
    }),
  ),
  programSemester: z.array(
    z.object({
      semester: z.string(),
      unitAtauBab: z.string(),
      alokasiJP: z.number(),
      bulanPelaksanaan: z.string(),
      pekanKe: z.string(),
      bentukAsesmen: z.string(),
    }),
  ),
  rekapitulasiJP: z.object({
    totalJPGanjil: z.number(),
    totalJPGenap: z.number(),
    totalJPTahunan: z.number(),
    catatanP5: z.string(),
  }),
});
export type ProtaPromesOutput = z.infer<typeof protaPromesOutputSchema>;

// 13. AI Teaching Journal
export const teachingJournalInputSchema = educationIdentityInputSchema.extend({
  meetingDate: z.string().trim().min(4).max(40),
  meetingNumber: z.coerce.number().int().min(1).max(100).default(1),
  className: z.string().trim().min(1, 'Nama kelas/rombel wajib diisi').max(60),
  attendanceSummary: z.string().trim().max(200).default('Hadir 30/32 siswa (1 izin, 1 sakit)'),
  actualProgress: z.string().trim().min(5, 'Ringkasan pelaksanaan wajib diisi').max(1000),
  classDynamics: z.string().trim().max(800).default('Siswa cukup antusias pada sesi diskusi kelompok'),
  obstacles: z.string().trim().max(600).default('Waktu diskusi sedikit melebihi estimasi'),
});
export type TeachingJournalInput = z.infer<typeof teachingJournalInputSchema>;

export const teachingJournalOutputSchema = z.object({
  title: z.string(),
  summary: z.string(),
  ringkasanPelaksanaan: z.string(),
  ketercapaianTujuan: z.object({
    status: z.string(),
    persentaseEstimasi: z.number(),
    uraian: z.string(),
  }),
  catatanKehadiranDanDinamika: z.string(),
  analisisHambatan: z.array(z.string()),
  refleksiPendidik: z.array(z.string()),
  rencanaTindakLanjut: z.array(
    z.object({
      tindakan: z.string(),
      sasaran: z.string(),
      waktuPelaksanaan: z.string(),
    }),
  ),
});
export type TeachingJournalOutput = z.infer<typeof teachingJournalOutputSchema>;

// 14. AI Student Report Generator (Privacy-First with Pseudonymization)
export const studentReportInputSchema = educationIdentityInputSchema.extend({
  studentName: z.string().trim().min(2, 'Nama/Pseudonim peserta didik wajib diisi').max(120),
  isPseudonymized: z.boolean().default(true),
  assessmentPeriod: z.string().trim().max(80).default('Akhir Semester Ganjil'),
  competencyFocus: z.string().trim().max(600).optional().default(''),
  finalScore: z.coerce.number().min(0).max(100).default(85),
  kkm: z.coerce.number().min(50).max(100).default(75),
  masteredCompetencies: z.string().trim().min(5, 'Kekuatan/kompetensi yang dikuasai wajib diisi').max(800),
  developingCompetencies: z.string().trim().max(800).default(''),
  attitudeHighlights: z.string().trim().max(500).default('Aktif berdiskusi, sopan, dan bertanggung jawab'),
  teacherNotes: z.string().trim().max(500).optional().default(''),
  tone: z.enum(['formal_akademis', 'hangat_konstruktif']).default('hangat_konstruktif'),
});
export type StudentReportInput = z.infer<typeof studentReportInputSchema>;

export const studentReportOutputSchema = z.object({
  title: z.string(),
  summary: z.string(),
  namaSiswa: z.string(),
  nilaiAkhir: z.number(),
  predikat: z.string(),
  deskripsiPerkembangan: z.string().optional(),
  deskripsiCapaianKompetensi: z.string(),
  kekuatanUtama: z.array(z.string()),
  areaPengembangan: z.array(z.string()),
  rekomendasiPembelajaran: z.array(z.string()).optional(),
  rekomendasiRemedial: z.string().optional(),
  rekomendasiPengayaan: z.string().optional(),
  catatanWaliKelas: z.string(),
  rekomendasiUntukOrangTua: z.array(z.string()),
});
export type StudentReportOutput = z.infer<typeof studentReportOutputSchema>;

// 15. AI Remedial & Enrichment Planner
export const remedialEnrichmentInputSchema = educationIdentityInputSchema.extend({
  kkm: z.coerce.number().min(50).max(100).default(75),
  averageClassScore: z.coerce.number().min(0).max(100).default(76),
  belowKkmCount: z.coerce.number().int().min(0).max(200).default(8),
  aboveKkmCount: z.coerce.number().int().min(0).max(200).default(24),
  commonMisconceptions: z.string().trim().min(5, 'Miskonsepsi/kesulitan umum wajib diisi').max(1000),
});
export type RemedialEnrichmentInput = z.infer<typeof remedialEnrichmentInputSchema>;

export const remedialEnrichmentOutputSchema = z.object({
  title: z.string(),
  summary: z.string(),
  analisisKetuntasan: z.object({
    persentaseKetuntasan: z.number(),
    kategoriKlasikal: z.string(),
    diagnosisKesulitan: z.array(z.string()),
  }),
  programRemedial: z.object({
    bentukLayanan: z.string(),
    strategiPembelajaran: z.array(z.string()),
    langkahPelaksanaan: z.array(z.string()),
    contohInstrumenTesUlang: z.array(z.string()),
  }),
  programPengayaan: z.object({
    fokusPengayaan: z.string(),
    aktivitasTantangan: z.array(z.string()),
    produkAtauProyek: z.string(),
  }),
  tabelMonitoring: z.array(
    z.object({
      kelompok: z.string(),
      targetCapaian: z.string(),
      indikatorKeberhasilan: z.string(),
      jadwal: z.string(),
    }),
  ),
});
export type RemedialEnrichmentOutput = z.infer<typeof remedialEnrichmentOutputSchema>;
