export const EDUCATION_LEVEL_CODES = ['sd', 'smp', 'sma', 'smk', 'pt', 'kursus'] as const;
export type EducationLevelCode = (typeof EDUCATION_LEVEL_CODES)[number];

export const CURRICULUM_CODES = [
  'kurikulum_merdeka',
  'kurikulum_2013',
  'obe_pt',
  'cambridge',
  'custom',
] as const;
export type CurriculumCode = (typeof CURRICULUM_CODES)[number];

export const EXPORT_FORMATS = ['docx', 'pdf', 'xlsx', 'pptx', 'html'] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export const DOCUMENT_STATUSES = ['draft', 'published', 'archived'] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export const USER_ROLES = ['user', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const EDUCATOR_TYPES = ['teacher', 'lecturer', 'instructor'] as const;
export type EducatorType = (typeof EDUCATOR_TYPES)[number];

export const USER_PLANS = ['free', 'pro', 'institution'] as const;
export type UserPlan = (typeof USER_PLANS)[number];

export const MODULE_CATEGORIES = [
  'perencanaan',
  'bahan_ajar',
  'asesmen',
  'administrasi',
  'asisten_ai',
  'manajemen',
] as const;
export type ModuleCategory = (typeof MODULE_CATEGORIES)[number];

export const CATEGORY_LABELS_ID: Record<ModuleCategory, string> = {
  perencanaan: 'Perencanaan Pembelajaran',
  bahan_ajar: 'Bahan Ajar & LKPD',
  asesmen: 'Asesmen & Bank Soal',
  administrasi: 'Administrasi & Laporan',
  asisten_ai: 'Asisten & Referensi AI',
  manajemen: 'Editor, Template & Dokumen',
};

export const BLOOM_LEVELS = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'] as const;
export type BloomLevel = (typeof BLOOM_LEVELS)[number];

export const HOTS_BLOOM_LEVELS = ['C4', 'C5', 'C6'] as const;
export type HotsBloomLevel = (typeof HOTS_BLOOM_LEVELS)[number];

export const QUESTION_TYPES = [
  'pilihan_ganda',
  'multiple_response',
  'benar_salah',
  'menjodohkan',
  'isian_singkat',
  'esai',
  'studi_kasus',
  'hots',
  'berbasis_teks',
  'berbasis_tabel_data',
] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const QUESTION_TYPE_LABELS_ID: Record<QuestionType, string> = {
  pilihan_ganda: 'Pilihan Ganda',
  multiple_response: 'Multiple Response (PG Kompleks)',
  benar_salah: 'Benar / Salah',
  menjodohkan: 'Menjodohkan',
  isian_singkat: 'Isian Singkat',
  esai: 'Esai / Uraian',
  studi_kasus: 'Studi Kasus',
  hots: 'Soal HOTS (C4–C6)',
  berbasis_teks: 'Soal Berbasis Teks / Bacaan',
  berbasis_tabel_data: 'Soal Berbasis Tabel / Data',
};

export const DIFFICULTY_LEVELS = ['mudah', 'sedang', 'sulit'] as const;
export type DifficultyLevel = (typeof DIFFICULTY_LEVELS)[number];

export const SUPPORTED_LANGUAGES = ['id', 'en'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];
