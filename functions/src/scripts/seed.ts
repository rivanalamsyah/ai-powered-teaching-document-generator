import fs from 'node:fs';
import path from 'node:path';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { GENERATOR_MODULE_IDS } from '@edudoc/shared';
import { getDefaultModulePromptSpecs } from '../ai/prompts/modulePrompts.js';

/**
 * Resolve Firebase Admin credentials for local CLI seeding:
 * 1) FIREBASE_SERVICE_ACCOUNT_JSON env var
 * 2) apps/api/.env FIREBASE_SERVICE_ACCOUNT_JSON (for local Spark setups)
 * 3) Default ADC / GOOGLE_APPLICATION_CREDENTIALS
 */
function loadSeedApp(): void {
  if (getApps().length > 0) return;

  let saJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  let projectId = process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT || 'ajarinai';

  if (!saJson && !process.env.GOOGLE_APPLICATION_CREDENTIALS && !process.env.FIRESTORE_EMULATOR_HOST) {
    const candidateEnv = path.resolve(process.cwd(), '../apps/api/.env');
    if (fs.existsSync(candidateEnv)) {
      const lines = fs.readFileSync(candidateEnv, 'utf-8').split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eq = trimmed.indexOf('=');
        if (eq === -1) continue;
        const k = trimmed.slice(0, eq).trim();
        const v = trimmed.slice(eq + 1).trim();
        if (k === 'FIREBASE_SERVICE_ACCOUNT_JSON' && v) saJson = v;
        if (k === 'FIREBASE_PROJECT_ID' && v) projectId = v;
      }
    }
  }

  if (saJson) {
    const parsed = JSON.parse(saJson) as { project_id?: string };
    initializeApp({
      credential: cert(parsed as Record<string, string>),
      projectId: parsed.project_id || projectId,
    });
    return;
  }

  initializeApp({ projectId });
}

loadSeedApp();

const db = getFirestore();
const now = new Date().toISOString();

const baseMeta = {
  ownerId: 'system',
  createdBy: 'system',
  status: 'active',
  createdAt: now,
  updatedAt: now,
  metadata: { seeded: true, seedVersion: '2.0.0' },
};

async function seed(): Promise<void> {
  console.log('Seeding EduDoc AI dynamic Firestore collections...');

  // 1. educationLevels (6 jenjang pendidikan)
  const levels = [
    {
      id: 'sd',
      code: 'sd',
      name: 'Sekolah Dasar (SD/MI)',
      shortName: 'SD',
      grades: [
        'Kelas 1 (Fase A)',
        'Kelas 2 (Fase A)',
        'Kelas 3 (Fase B)',
        'Kelas 4 (Fase B)',
        'Kelas 5 (Fase C)',
        'Kelas 6 (Fase C)',
      ],
      curricula: ['kurikulum_merdeka', 'kurikulum_2013'],
      order: 1,
    },
    {
      id: 'smp',
      code: 'smp',
      name: 'Sekolah Menengah Pertama (SMP/MTs)',
      shortName: 'SMP',
      grades: ['Kelas 7 (Fase D)', 'Kelas 8 (Fase D)', 'Kelas 9 (Fase D)'],
      curricula: ['kurikulum_merdeka', 'kurikulum_2013'],
      order: 2,
    },
    {
      id: 'sma',
      code: 'sma',
      name: 'Sekolah Menengah Atas (SMA/MA)',
      shortName: 'SMA',
      grades: ['Kelas 10 (Fase E)', 'Kelas 11 (Fase F)', 'Kelas 12 (Fase F)'],
      curricula: ['kurikulum_merdeka', 'kurikulum_2013', 'cambridge'],
      order: 3,
    },
    {
      id: 'smk',
      code: 'smk',
      name: 'Sekolah Menengah Kejuruan (SMK/MAK)',
      shortName: 'SMK',
      grades: ['Kelas 10 (Fase E)', 'Kelas 11 (Fase F)', 'Kelas 12 (Fase F)'],
      curricula: ['kurikulum_merdeka', 'kurikulum_2013'],
      order: 4,
    },
    {
      id: 'pt',
      code: 'pt',
      name: 'Perguruan Tinggi (D3/D4/S1/S2)',
      shortName: 'PT',
      grades: [
        'Semester 1',
        'Semester 2',
        'Semester 3',
        'Semester 4',
        'Semester 5',
        'Semester 6',
        'Semester 7',
        'Semester 8',
      ],
      curricula: ['obe_pt', 'custom'],
      order: 5,
    },
    {
      id: 'kursus',
      code: 'kursus',
      name: 'Lembaga Kursus & Pelatihan',
      shortName: 'Kursus',
      grades: ['Dasar (Beginner)', 'Menengah (Intermediate)', 'Lanjut (Advanced)'],
      curricula: ['custom'],
      order: 6,
    },
  ];
  for (const l of levels) {
    await db.collection('educationLevels').doc(l.id).set({ ...baseMeta, ...l }, { merge: true });
  }

  // 2. subjects (18 mata pelajaran lintas jenjang)
  const subjects = [
    { id: 'matematika', name: 'Matematika', code: 'MTK', educationLevelCodes: ['sd', 'smp', 'sma', 'smk', 'pt'], category: 'Sains & Matematika', isActive: true },
    { id: 'bahasa-indonesia', name: 'Bahasa Indonesia', code: 'BIN', educationLevelCodes: ['sd', 'smp', 'sma', 'smk', 'pt'], category: 'Bahasa', isActive: true },
    { id: 'bahasa-inggris', name: 'Bahasa Inggris', code: 'BIG', educationLevelCodes: ['sd', 'smp', 'sma', 'smk', 'pt', 'kursus'], category: 'Bahasa', isActive: true },
    { id: 'ipa', name: 'Ilmu Pengetahuan Alam (IPA)', code: 'IPA', educationLevelCodes: ['sd', 'smp'], category: 'Sains & Matematika', isActive: true },
    { id: 'ips', name: 'Ilmu Pengetahuan Sosial (IPS)', code: 'IPS', educationLevelCodes: ['sd', 'smp'], category: 'Sosial', isActive: true },
    { id: 'fisika', name: 'Fisika', code: 'FIS', educationLevelCodes: ['sma', 'smk', 'pt'], category: 'Sains & Matematika', isActive: true },
    { id: 'kimia', name: 'Kimia', code: 'KIM', educationLevelCodes: ['sma', 'smk', 'pt'], category: 'Sains & Matematika', isActive: true },
    { id: 'biologi', name: 'Biologi', code: 'BIO', educationLevelCodes: ['sma', 'pt'], category: 'Sains & Matematika', isActive: true },
    { id: 'informatika', name: 'Informatika / Ilmu Komputer', code: 'INF', educationLevelCodes: ['smp', 'sma', 'smk', 'pt', 'kursus'], category: 'Teknologi', isActive: true },
    { id: 'ekonomi', name: 'Ekonomi & Bisnis', code: 'EKO', educationLevelCodes: ['sma', 'smk', 'pt'], category: 'Sosial', isActive: true },
    { id: 'geografi', name: 'Geografi', code: 'GEO', educationLevelCodes: ['sma'], category: 'Sosial', isActive: true },
    { id: 'sosiologi', name: 'Sosiologi', code: 'SOS', educationLevelCodes: ['sma', 'pt'], category: 'Sosial', isActive: true },
    { id: 'pendidikan-pancasila', name: 'Pendidikan Pancasila', code: 'PPK', educationLevelCodes: ['sd', 'smp', 'sma', 'smk', 'pt'], category: 'Humaniora', isActive: true },
    { id: 'sejarah', name: 'Sejarah', code: 'SEJ', educationLevelCodes: ['smp', 'sma', 'smk'], category: 'Humaniora', isActive: true },
    { id: 'pai', name: 'Pendidikan Agama & Budi Pekerti', code: 'PAI', educationLevelCodes: ['sd', 'smp', 'sma', 'smk', 'pt'], category: 'Humaniora', isActive: true },
    { id: 'seni-budaya', name: 'Seni Budaya & Prakarya', code: 'SBP', educationLevelCodes: ['sd', 'smp', 'sma'], category: 'Seni & Keterampilan', isActive: true },
    { id: 'pjok', name: 'Pendidikan Jasmani, Olahraga & Kesehatan', code: 'PJK', educationLevelCodes: ['sd', 'smp', 'sma', 'smk'], category: 'Olahraga & Kesehatan', isActive: true },
    { id: 'produktif-rpl', name: 'Rekayasa Perangkat Lunak (RPL)', code: 'RPL', educationLevelCodes: ['smk', 'pt', 'kursus'], category: 'Kejuruan', isActive: true },
  ];
  for (const s of subjects) {
    await db.collection('subjects').doc(s.id).set({ ...baseMeta, ...s }, { merge: true });
  }

  // 3. systemSettings
  await db.collection('systemSettings').doc('global').set(
    {
      ...baseMeta,
      id: 'global',
      maintenanceMode: false,
      defaultQuotas: {
        free: { monthlyGenerations: 50, maxReferences: 10, maxUploadSizeMb: 10 },
        pro: { monthlyGenerations: 500, maxReferences: 100, maxUploadSizeMb: 10 },
        institution: { monthlyGenerations: 5000, maxReferences: 500, maxUploadSizeMb: 10 },
      },
      rateLimits: {
        requestsPerMinute: 12,
        requestsPerDay: 200,
      },
      allowedUploadMimeTypes: [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/plain',
        'text/markdown',
      ],
      supportedLanguages: ['id', 'en'],
    },
    { merge: true },
  );

  // 4. aiConfigurations (default + module presets)
  const aiConfigs = [
    { id: 'default', provider: 'gemini', model: 'gemini-3.8-flash', fallbackModel: 'gemini-3-flash-preview', temperature: 0.5, maxOutputTokens: 8192, topP: 0.92, isActive: true },
    { id: 'modul-ajar', provider: 'gemini', model: 'gemini-3.8-flash', fallbackModel: 'gemini-3-flash-preview', temperature: 0.45, maxOutputTokens: 8192, topP: 0.9, isActive: true },
    { id: 'hots-questions', provider: 'gemini', model: 'gemini-3.8-flash', fallbackModel: 'gemini-3-flash-preview', temperature: 0.4, maxOutputTokens: 8192, topP: 0.9, isActive: true },
    { id: 'teaching-assistant', provider: 'gemini', model: 'gemini-3.8-flash', fallbackModel: 'gemini-3-flash-preview', temperature: 0.6, maxOutputTokens: 4096, topP: 0.92, isActive: true },
    { id: 'reference-reader', provider: 'gemini', model: 'gemini-3.8-flash', fallbackModel: 'gemini-3-flash-preview', temperature: 0.3, maxOutputTokens: 2048, topP: 0.9, isActive: true },
    { id: 'quality-reviewer', provider: 'gemini', model: 'gemini-3.8-flash', fallbackModel: 'gemini-3-flash-preview', temperature: 0.2, maxOutputTokens: 4096, topP: 0.85, isActive: true },
  ];
  for (const cfg of aiConfigs) {
    await db.collection('aiConfigurations').doc(cfg.id).set({ ...baseMeta, ...cfg }, { merge: true });
  }

  // 5. promptTemplates (15 generator modules — preserve admin customizations if already edited)
  const defaultPrompts = getDefaultModulePromptSpecs();
  for (const moduleType of GENERATOR_MODULE_IDS) {
    const ref = db.collection('promptTemplates').doc(moduleType);
    const existing = await ref.get();
    if (!existing.exists) {
      const spec = defaultPrompts[moduleType];
      await ref.set({
        ...baseMeta,
        id: moduleType,
        moduleType,
        roleInstruction: spec.roleInstruction,
        pedagogicalGuidelines: spec.pedagogicalGuidelines,
        version: 1,
        isActive: true,
      });
    }
  }

  // 6. documentTemplates (15 public templates covering every generator module)
  const templates = [
    {
      id: 'tpl-lesson-planner-5e',
      isPublic: true,
      moduleType: 'lesson-planner',
      category: 'perencanaan',
      name: 'Lesson Plan Model 5E Berdiferensiasi (90 Menit)',
      description: 'Rencana sesi pembelajaran 5E (Engage, Explore, Explain, Elaborate, Evaluate) lengkap dengan aktivitas guru-siswa dan diferensiasi.',
      educationLevelCode: 'all',
      defaultValues: { modelPembelajaran: '5E Instructional Model', durationMinutes: 90 },
      structurePreset: ['Tujuan', 'Media & Ice Breaker', 'Tahapan 5E', 'Diferensiasi', 'Refleksi'],
      usageCount: 96,
      tags: ['Lesson Plan', '5E', 'Diferensiasi'],
    },
    {
      id: 'tpl-modul-ajar-pbl',
      isPublic: true,
      moduleType: 'modul-ajar',
      category: 'perencanaan',
      name: 'Modul Ajar Kurikulum Merdeka (PBL)',
      description: 'Template Modul Ajar berbasis Problem Based Learning dengan asesmen diagnostik, formatif, dan sumatif.',
      educationLevelCode: 'sma',
      defaultValues: { modelPembelajaran: 'Problem Based Learning (PBL)', jumlahPertemuan: 2, curriculum: 'kurikulum_merdeka' },
      structurePreset: ['Informasi Umum', 'Komponen Inti', 'Kegiatan Pembelajaran', 'Asesmen', 'Lampiran'],
      usageCount: 142,
      tags: ['Kurikulum Merdeka', 'PBL', 'SMA'],
    },
    {
      id: 'tpl-rpp-k13-lengkap',
      isPublic: true,
      moduleType: 'rpp',
      category: 'perencanaan',
      name: 'Template RPP Lengkap + Instrumen Penilaian',
      description: 'RPP standar lengkap mencakup KI/KD, IPK, Tujuan ABCD, langkah 5M, instrumen penilaian, dan refleksi.',
      educationLevelCode: 'all',
      defaultValues: { templateRpp: 'rpp_lengkap_k13', pendekatanPembelajaran: 'Saintifik (5M)' },
      structurePreset: ['Identitas', 'Tujuan', 'Materi', 'Langkah 5M', 'Instrumen Penilaian', 'Refleksi'],
      usageCount: 118,
      tags: ['RPP', '5M', 'K13'],
    },
    {
      id: 'tpl-lkpd-eksplorasi',
      isPublic: true,
      moduleType: 'lkpd',
      category: 'bahan_ajar',
      name: 'LKPD Eksplorasi Kelompok & Tabel Pengamatan',
      description: 'Lembar kerja kolaboratif untuk pembelajaran berbasis penyelidikan dengan rubrik refleksi diri.',
      educationLevelCode: 'smp',
      defaultValues: { lkpdType: 'observasi', workMode: 'kelompok', includeObservationTable: true, includeAnswerSpaces: true },
      structurePreset: ['Petunjuk Belajar', 'Alat & Bahan', 'Aktivitas', 'Tabel Pengamatan', 'Analisis'],
      usageCount: 105,
      tags: ['LKPD', 'Kelompok', 'Eksplorasi'],
    },
    {
      id: 'tpl-materi-handout-lengkap',
      isPublic: true,
      moduleType: 'teaching-materials',
      category: 'bahan_ajar',
      name: 'Template Bahan Ajar & Handout + Studi Kasus',
      description: 'Materi pembelajaran lengkap dengan peta konsep, tabel ringkas, rekomendasi visual, contoh soal, dan glosarium.',
      educationLevelCode: 'all',
      defaultValues: { materialFormat: 'materi_lengkap', depthLevel: 'menengah', includeCaseStudy: true },
      structurePreset: ['Pendahuluan', 'Peta Konsep', 'Bab Materi', 'Studi Kasus', 'Contoh Soal', 'Glosarium'],
      usageCount: 112,
      tags: ['Bahan Ajar', 'Handout', 'Materi'],
    },
    {
      id: 'tpl-assessment-sumatif',
      isPublic: true,
      moduleType: 'assessment',
      category: 'asesmen',
      name: 'Paket Asesmen Sumatif + Kisi-Kisi & Pedoman Skor',
      description: 'Asesmen sumatif terstandar dengan pemetaan kisi-kisi 1-ke-1, level Bloom C1–C6, kunci jawaban, dan pembahasan.',
      educationLevelCode: 'all',
      defaultValues: { assessmentType: 'sumatif', questionCount: 15 },
      structurePreset: ['Kisi-Kisi Soal', 'Naskah Soal', 'Kunci & Pembahasan', 'Pedoman Penskoran'],
      usageCount: 131,
      tags: ['Asesmen', 'Sumatif', 'Kisi-Kisi'],
    },
    {
      id: 'tpl-question-bank-berjenjang',
      isPublic: true,
      moduleType: 'question-bank',
      category: 'asesmen',
      name: 'Bank Soal Terstandar Multi-Level (Mudah–Sulit)',
      description: 'Koleksi butir soal terstruktur dengan proporsi kesulitan berimbang, kode unik, level Bloom, dan pembahasan.',
      educationLevelCode: 'all',
      defaultValues: { easyCount: 5, mediumCount: 5, hardCount: 5 },
      structurePreset: ['Distribusi Soal', 'Butir Soal Mudah', 'Butir Soal Sedang', 'Butir Soal Sulit'],
      usageCount: 91,
      tags: ['Bank Soal', 'Multi-Level', 'Evaluasi'],
    },
    {
      id: 'tpl-quiz-formatif-cepat',
      isPublic: true,
      moduleType: 'quiz',
      category: 'asesmen',
      name: 'Kuis Formatif Kelas Cepat (15 Menit)',
      description: 'Kuis interaktif ringkas untuk cek pemahaman akhir sesi lengkap dengan poin dan tabel interpretasi skor.',
      educationLevelCode: 'all',
      defaultValues: { durationMinutes: 15, questionCount: 10 },
      structurePreset: ['Petunjuk Kuis', 'Pertanyaan Cepat', 'Kunci & Penjelasan', 'Interpretasi Skor'],
      usageCount: 84,
      tags: ['Kuis', 'Formatif', 'Cepat'],
    },
    {
      id: 'tpl-hots-c4-c6',
      isPublic: true,
      moduleType: 'hots-questions',
      category: 'asesmen',
      name: 'Paket Soal HOTS Berbasis Stimulus Kasus (C4–C6)',
      description: 'Kumpulan soal penalaran tingkat tinggi lengkap dengan stimulus nyata dan rubrik penskoran.',
      educationLevelCode: 'all',
      defaultValues: { bloomTargets: ['C4', 'C5', 'C6'], stimulusType: 'studi_kasus', questionCount: 5 },
      structurePreset: ['Stimulus', 'Indikator HOTS', 'Pertanyaan', 'Kunci & Rubrik'],
      usageCount: 158,
      tags: ['HOTS', 'C4-C6', 'AKM'],
    },
    {
      id: 'tpl-rubrik-proyek',
      isPublic: true,
      moduleType: 'rubric',
      category: 'asesmen',
      name: 'Rubrik Penilaian Proyek Analitik 4 Skala',
      description: 'Rubrik analitik berbobot untuk menilai presentasi, proyek P5, atau praktikum kejuruan.',
      educationLevelCode: 'all',
      defaultValues: { rubricType: 'analitik', scaleLevels: 4, criteriaCount: 4 },
      structurePreset: ['Skala Penilaian', 'Matriks Kriteria', 'Konversi Nilai'],
      usageCount: 95,
      tags: ['Rubrik', 'Proyek', 'Analitik'],
    },
    {
      id: 'tpl-academic-planner-tahunan',
      isPublic: true,
      moduleType: 'academic-planner',
      category: 'administrasi',
      name: 'Kalender & Perencanaan Minggu Efektif Tahunan',
      description: 'Pemetaan minggu efektif, hari libur, agenda asesmen, dan total JP per bulan selama satu tahun ajaran.',
      educationLevelCode: 'all',
      defaultValues: { hoursPerWeek: 4 },
      structurePreset: ['Ringkasan JP', 'Rincian Bulanan', 'Agenda Evaluasi', 'Strategi Pembelajaran'],
      usageCount: 68,
      tags: ['Kalender Akademik', 'Pekan Efektif', 'JP'],
    },
    {
      id: 'tpl-prota-promes-merdeka',
      isPublic: true,
      moduleType: 'prota-promes',
      category: 'administrasi',
      name: 'Prota & Promes Tahunan + Alokasi P5',
      description: 'Program Tahunan dan Program Semester otomatis lengkap dengan distribusi JP per pekan.',
      educationLevelCode: 'all',
      defaultValues: { hoursPerWeek: 4, effectiveWeeksGanjil: 18, effectiveWeeksGenap: 16, includeP5Allocation: true },
      structurePreset: ['Program Tahunan', 'Program Semester', 'Rekapitulasi JP'],
      usageCount: 79,
      tags: ['Prota', 'Promes', 'Administrasi'],
    },
    {
      id: 'tpl-jurnal-mengajar-reflektif',
      isPublic: true,
      moduleType: 'teaching-journal',
      category: 'administrasi',
      name: 'Jurnal Mengajar Harian & Refleksi Pedagogis',
      description: 'Format dokumentasi ketercapaian tujuan, dinamika kelas, analisis hambatan, dan tindak lanjut pertemuan berikutnya.',
      educationLevelCode: 'all',
      defaultValues: {},
      structurePreset: ['Ringkasan Pelaksanaan', 'Ketercapaian Tujuan', 'Analisis Hambatan', 'Tindak Lanjut'],
      usageCount: 64,
      tags: ['Jurnal Mengajar', 'Refleksi', 'Supervisi'],
    },
    {
      id: 'tpl-laporan-perkembangan-siswa',
      isPublic: true,
      moduleType: 'student-report',
      category: 'administrasi',
      name: 'Template Laporan Perkembangan Siswa & Narasi Rapor',
      description: 'Laporan perkembangan siswa personal & konstruktif mencakup kekuatan, area pengembangan, remedial/pengayaan, dan catatan orang tua.',
      educationLevelCode: 'all',
      defaultValues: { tone: 'hangat_konstruktif', assessmentPeriod: 'Akhir Semester Ganjil' },
      structurePreset: ['Ringkasan Capaian', 'Deskripsi Perkembangan', 'Kekuatan', 'Rekomendasi', 'Catatan Wali Kelas'],
      usageCount: 93,
      tags: ['Laporan', 'Rapor', 'Wali Kelas'],
    },
    {
      id: 'tpl-remedial-pengayaan-klasikal',
      isPublic: true,
      moduleType: 'remedial-enrichment',
      category: 'administrasi',
      name: 'Program Remedial & Pengayaan Berdiferensiasi',
      description: 'Analisis ketuntasan klasikal, diagnosis miskonsepsi, instrumen tes ulang remedial, dan aktivitas pengayaan menantang.',
      educationLevelCode: 'all',
      defaultValues: {},
      structurePreset: ['Analisis Ketuntasan', 'Program Remedial', 'Program Pengayaan', 'Tabel Monitoring'],
      usageCount: 71,
      tags: ['Remedial', 'Pengayaan', 'Ketuntasan'],
    },
  ];
  for (const tpl of templates) {
    await db.collection('documentTemplates').doc(tpl.id).set({ ...baseMeta, ...tpl }, { merge: true });
  }

  // 7. curriculumReferences (10 referensi kurikulum lintas jenjang)
  const curriculumRefs = [
    {
      id: 'km-sd-mtk-b',
      curriculum: 'kurikulum_merdeka',
      educationLevelCode: 'sd',
      subjectCode: 'MTK',
      phaseOrGrade: 'Fase B (Kelas 3–4)',
      title: 'Capaian Pembelajaran Matematika SD Fase B',
      cpOrKi: 'Peserta didik menunjukkan pemahaman dan intuisi bilangan cacah sampai 10.000, melakukan operasi hitung, memahami pecahan sederhana, mengukur panjang/berat/luas, dan mendeskripsikan ciri bangun datar.',
      elements: [
        { name: 'Bilangan', description: 'Bilangan cacah hingga 10.000, nilai tempat, operasi hitung, dan pecahan senilai.' },
        { name: 'Pengukuran & Geometri', description: 'Pengukuran panjang, berat, luas persegi/persegi panjang, serta sifat bangun datar.' },
      ],
    },
    {
      id: 'km-sd-bin-c',
      curriculum: 'kurikulum_merdeka',
      educationLevelCode: 'sd',
      subjectCode: 'BIN',
      phaseOrGrade: 'Fase C (Kelas 5–6)',
      title: 'Capaian Pembelajaran Bahasa Indonesia SD Fase C',
      cpOrKi: 'Peserta didik mampu menganalisis informasi dari teks eksplanasi, laporan hasil pengamatan, dan karya sastra, serta menulis teks argumentasi dan narasi dengan kaidah EYD yang tepat.',
      elements: [
        { name: 'Menyimak & Membaca', description: 'Mengidentifikasi ide pokok, fakta dan opini, serta pesan teks informasional maupun sastra.' },
        { name: 'Berbicara & Menulis', description: 'Menyajikan gagasan secara runtut dan menulis teks eksplanasi/narasi dengan kosakata baku.' },
      ],
    },
    {
      id: 'km-smp-ipa-d',
      curriculum: 'kurikulum_merdeka',
      educationLevelCode: 'smp',
      subjectCode: 'IPA',
      phaseOrGrade: 'Fase D (Kelas 7–9)',
      title: 'Capaian Pembelajaran IPA Terpadu SMP Fase D',
      cpOrKi: 'Peserta didik mampu melakukan pengukuran besaran fisis, mengidentifikasi sifat zat dan perubahannya, menganalisis sistem organisasi kehidupan, interaksi ekosistem, gerak dan gaya, serta fenomena kelistrikan dan kemagnetan.',
      elements: [
        { name: 'Pemahaman IPA', description: 'Zat dan kalor, klasifikasi makhluk hidup, sistem organ, energi, getaran-gelombang, dan tata surya.' },
        { name: 'Keterampilan Proses', description: 'Mengamati, merumuskan hipotesis, merancang penyelidikan ilmiah, mengolah data, dan mengomunikasikan hasil.' },
      ],
    },
    {
      id: 'km-smp-inf-d',
      curriculum: 'kurikulum_merdeka',
      educationLevelCode: 'smp',
      subjectCode: 'INF',
      phaseOrGrade: 'Fase D (Kelas 7–9)',
      title: 'Capaian Pembelajaran Informatika SMP Fase D',
      cpOrKi: 'Peserta didik mampu menerapkan berpikir komputasional (dekomposisi, pengenalan pola, abstraksi, algoritma), memahami sistem komputer dan jaringan dasar, serta mengembangkan program visual sederhana secara etis.',
      elements: [
        { name: 'Berpikir Komputasional', description: 'Pemecahan masalah optimasi penjadwalan, struktur data himpunan/graf sederhana, dan representasi biner.' },
        { name: 'Algoritma & Pemrograman', description: 'Pengembangan program blok/teks dasar dengan percabangan, perulangan, dan variabel.' },
      ],
    },
    {
      id: 'km-sma-mtk-e',
      curriculum: 'kurikulum_merdeka',
      educationLevelCode: 'sma',
      subjectCode: 'MTK',
      phaseOrGrade: 'Fase E (Kelas 10)',
      title: 'Capaian Pembelajaran Matematika SMA Fase E',
      cpOrKi: 'Pada akhir fase E, peserta didik dapat menggeneralisasi sifat-sifat operasi bilangan berpangkat, menerapkan barisan dan deret, menyelesaikan masalah SPLTV, fungsi kuadrat, trigonometri dasar, dan analisis data.',
      elements: [
        { name: 'Bilangan', description: 'Eksponen, logaritma, barisan dan deret aritmetika serta geometri.' },
        { name: 'Aljabar dan Fungsi', description: 'Sistem persamaan linear tiga variabel, pertidaksamaan, fungsi kuadrat dan eksponensial.' },
        { name: 'Analisis Data dan Peluang', description: 'Representasi data, ukuran pemusatan, penyebaran, dan peluang kejadian majemuk.' },
      ],
    },
    {
      id: 'km-sma-fis-f',
      curriculum: 'kurikulum_merdeka',
      educationLevelCode: 'sma',
      subjectCode: 'FIS',
      phaseOrGrade: 'Fase F (Kelas 11–12)',
      title: 'Capaian Pembelajaran Fisika SMA Fase F',
      cpOrKi: 'Peserta didik mampu menerapkan konsep vektor, kinematika dan dinamika gerak, fluida statis dan dinamis, termodinamika, gelombang cahaya-bunyi, listrik dinamis, induksi elektromagnetik, serta fisika modern.',
      elements: [
        { name: 'Pemahaman Fisika', description: 'Analisis kuantitatif hukum Newton, kekekalan energi & momentum, rangkaian AC/DC, dan teori kuantum dasar.' },
        { name: 'Keterampilan Eksperimen', description: 'Merancang percobaan laboratorium, analisis ralat pengukuran, dan interpretasi grafik.' },
      ],
    },
    {
      id: 'km-sma-eko-f',
      curriculum: 'kurikulum_merdeka',
      educationLevelCode: 'sma',
      subjectCode: 'EKO',
      phaseOrGrade: 'Fase F (Kelas 11–12)',
      title: 'Capaian Pembelajaran Ekonomi SMA Fase F',
      cpOrKi: 'Peserta didik mampu menganalisis konsep pendapatan nasional, ketenagakerjaan, inflasi, kebijakan moneter dan fiskal, perdagangan internasional, serta menyusun siklus akuntansi perusahaan jasa dan dagang.',
      elements: [
        { name: 'Ekonomi Makro & Kebijakan', description: 'Pertumbuhan ekonomi, indeks harga, APBN/APBD, dan neraca pembayaran internasional.' },
        { name: 'Akuntansi Dasar', description: 'Persamaan dasar akuntansi, jurnal umum, buku besar, dan laporan keuangan sederhana.' },
      ],
    },
    {
      id: 'km-smk-rpl-f',
      curriculum: 'kurikulum_merdeka',
      educationLevelCode: 'smk',
      subjectCode: 'RPL',
      phaseOrGrade: 'Fase F (Kelas 11–12)',
      title: 'Capaian Pembelajaran Konsentrasi Keahlian RPL SMK Fase F',
      cpOrKi: 'Peserta didik mampu merancang basis data relasional, membangun aplikasi web & mobile berbasis arsitektur terstruktur/OOP, mengintegrasikan REST API, menerapkan pengujian perangkat lunak, serta mengelola repositori Git.',
      elements: [
        { name: 'Pemodelan & Basis Data', description: 'ERD, normalisasi basis data, query SQL lanjutan, dan keamanan data transaksi.' },
        { name: 'Pengembangan Web & Perangkat Bergerak', description: 'Frontend modern, backend API, autentikasi JWT/OAuth, dan deployment terukur.' },
      ],
    },
    {
      id: 'k13-sma-big-11',
      curriculum: 'kurikulum_2013',
      educationLevelCode: 'sma',
      subjectCode: 'BIG',
      phaseOrGrade: 'Kelas 11',
      title: 'Kompetensi Inti & Dasar Bahasa Inggris SMA Kelas XI (K-13)',
      cpOrKi: 'Memahami fungsi sosial, struktur teks, dan unsur kebahasaan teks interaksi transaksional, analytical exposition, personal letter, explanation text, dan song sesuai konteks penggunaannya.',
      elements: [
        { name: 'Analytical Exposition (KD 3.4 / 4.4)', description: 'Menangkap makna dan menyusun teks eksposisi analitis terkait isu aktual secara logis.' },
        { name: 'Explanation Text (KD 3.8 / 4.8)', description: 'Menganalisis hubungan sebab-akibat fenomena alam atau sosial dalam bahasa Inggris.' },
      ],
    },
    {
      id: 'obe-pt-inf-s1',
      curriculum: 'obe_pt',
      educationLevelCode: 'pt',
      subjectCode: 'INF',
      phaseOrGrade: 'Semester 3–4',
      title: 'Capaian Pembelajaran Lulusan (CPL) Teknik Informatika OBE',
      cpOrKi: 'Mahasiswa mampu merancang, menganalisis kompleksitas, dan mengimplementasikan struktur data serta algoritma efisien untuk menyelesaikan persoalan komputasi berskala industri secara kolaboratif dan beretika.',
      elements: [
        { name: 'CPMK-1 Analisis Algoritma', description: 'Evaluasi kompleksitas waktu/ruang (Big-O) dan pemilihan strategi divide-and-conquer, greedy, maupun dynamic programming.' },
        { name: 'CPMK-2 Rekayasa Sistem', description: 'Penerapan pengujian otomatis, code review, dan dokumentasi arsitektur perangkat lunak.' },
      ],
    },
  ];
  for (const cr of curriculumRefs) {
    await db.collection('curriculumReferences').doc(cr.id).set({ ...baseMeta, ...cr }, { merge: true });
  }

  // 8. Welcome notification for existing admin users (only if they have 0 notifications)
  const adminUsersSnap = await db.collection('users').where('role', '==', 'admin').get();
  for (const userDoc of adminUsersSnap.docs) {
    const existingNotif = await db
      .collection('notifications')
      .where('ownerId', '==', userDoc.id)
      .limit(1)
      .get();
    if (existingNotif.empty) {
      await db.collection('notifications').doc(`seed-welcome-${userDoc.id}`).set(
        {
          id: `seed-welcome-${userDoc.id}`,
          ownerId: userDoc.id,
          createdBy: 'system',
          type: 'system',
          title: 'Database & Katalog Awal Siap Digunakan',
          message:
            'Katalog jenjang (6), mata pelajaran (18), referensi kurikulum (10), template dokumen (15), konfigurasi AI (6), dan prompt modul (15) telah diinisialisasi.',
          actionUrl: '/admin',
          isRead: false,
          status: 'active',
          createdAt: now,
          updatedAt: now,
          metadata: { seeded: true },
        },
        { merge: true },
      );
    }
  }

  // 9. Audit log entry for initial database seeding
  await db.collection('adminAuditLogs').doc('seed-initial-v2').set(
    {
      id: 'seed-initial-v2',
      ownerId: 'system',
      createdBy: 'system',
      adminUid: 'system',
      adminEmail: 'system@edudoc.ai',
      action: 'SEED_INITIAL_DATA',
      targetType: 'system_settings',
      targetId: 'catalog_and_configs',
      reason: 'Inisialisasi data katalog & konfigurasi profesional awal platform',
      changes: {
        educationLevels: levels.length,
        subjects: subjects.length,
        aiConfigurations: aiConfigs.length,
        promptTemplates: GENERATOR_MODULE_IDS.length,
        documentTemplates: templates.length,
        curriculumReferences: curriculumRefs.length,
      },
      status: 'recorded',
      createdAt: now,
      updatedAt: now,
      metadata: { seeded: true },
    },
    { merge: true },
  );

  console.log(
    `Seed completed successfully! (${levels.length} levels, ${subjects.length} subjects, ${aiConfigs.length} AI configs, ${GENERATOR_MODULE_IDS.length} prompts, ${templates.length} templates, ${curriculumRefs.length} curriculum refs)`,
  );
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
