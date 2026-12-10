import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

if (getApps().length === 0) {
  initializeApp();
}

const db = getFirestore();
const now = new Date().toISOString();

const baseMeta = {
  ownerId: 'system',
  createdBy: 'system',
  status: 'active',
  createdAt: now,
  updatedAt: now,
  metadata: { seeded: true },
};

async function seed() {
  console.log('Seeding EduDoc AI dynamic Firestore collections...');

  // 1. educationLevels
  const levels = [
    { id: 'sd', code: 'sd', name: 'Sekolah Dasar (SD/MI)', shortName: 'SD', grades: ['Kelas 1 (Fase A)', 'Kelas 2 (Fase A)', 'Kelas 3 (Fase B)', 'Kelas 4 (Fase B)', 'Kelas 5 (Fase C)', 'Kelas 6 (Fase C)'], curricula: ['kurikulum_merdeka', 'kurikulum_2013'], order: 1 },
    { id: 'smp', code: 'smp', name: 'Sekolah Menengah Pertama (SMP/MTs)', shortName: 'SMP', grades: ['Kelas 7 (Fase D)', 'Kelas 8 (Fase D)', 'Kelas 9 (Fase D)'], curricula: ['kurikulum_merdeka', 'kurikulum_2013'], order: 2 },
    { id: 'sma', code: 'sma', name: 'Sekolah Menengah Atas (SMA/MA)', shortName: 'SMA', grades: ['Kelas 10 (Fase E)', 'Kelas 11 (Fase F)', 'Kelas 12 (Fase F)'], curricula: ['kurikulum_merdeka', 'kurikulum_2013', 'cambridge'], order: 3 },
    { id: 'smk', code: 'smk', name: 'Sekolah Menengah Kejuruan (SMK/MAK)', shortName: 'SMK', grades: ['Kelas 10 (Fase E)', 'Kelas 11 (Fase F)', 'Kelas 12 (Fase F)'], curricula: ['kurikulum_merdeka', 'kurikulum_2013'], order: 4 },
    { id: 'pt', code: 'pt', name: 'Perguruan Tinggi (D3/D4/S1/S2)', shortName: 'PT', grades: ['Semester 1', 'Semester 2', 'Semester 3', 'Semester 4', 'Semester 5', 'Semester 6', 'Semester 7', 'Semester 8'], curricula: ['obe_pt', 'custom'], order: 5 },
    { id: 'kursus', code: 'kursus', name: 'Lembaga Kursus & Pelatihan', shortName: 'Kursus', grades: ['Dasar (Beginner)', 'Menengah (Intermediate)', 'Lanjut (Advanced)'], curricula: ['custom'], order: 6 },
  ];
  for (const l of levels) {
    await db.collection('educationLevels').doc(l.id).set({ ...baseMeta, ...l }, { merge: true });
  }

  // 2. subjects
  const subjects = [
    { id: 'matematika', name: 'Matematika', code: 'MTK', educationLevelCodes: ['sd', 'smp', 'sma', 'smk', 'pt'], category: 'Sains & Matematika', isActive: true },
    { id: 'bahasa-indonesia', name: 'Bahasa Indonesia', code: 'BIN', educationLevelCodes: ['sd', 'smp', 'sma', 'smk', 'pt'], category: 'Bahasa', isActive: true },
    { id: 'bahasa-inggris', name: 'Bahasa Inggris', code: 'BIG', educationLevelCodes: ['sd', 'smp', 'sma', 'smk', 'pt', 'kursus'], category: 'Bahasa', isActive: true },
    { id: 'ipa', name: 'Ilmu Pengetahuan Alam (IPA)', code: 'IPA', educationLevelCodes: ['sd', 'smp'], category: 'Sains & Matematika', isActive: true },
    { id: 'fisika', name: 'Fisika', code: 'FIS', educationLevelCodes: ['sma', 'smk', 'pt'], category: 'Sains & Matematika', isActive: true },
    { id: 'kimia', name: 'Kimia', code: 'KIM', educationLevelCodes: ['sma', 'smk', 'pt'], category: 'Sains & Matematika', isActive: true },
    { id: 'biologi', name: 'Biologi', code: 'BIO', educationLevelCodes: ['sma', 'pt'], category: 'Sains & Matematika', isActive: true },
    { id: 'informatika', name: 'Informatika / Ilmu Komputer', code: 'INF', educationLevelCodes: ['smp', 'sma', 'smk', 'pt', 'kursus'], category: 'Teknologi', isActive: true },
    { id: 'ekonomi', name: 'Ekonomi & Bisnis', code: 'EKO', educationLevelCodes: ['sma', 'smk', 'pt'], category: 'Sosial', isActive: true },
    { id: 'pendidikan-pancasila', name: 'Pendidikan Pancasila', code: 'PPK', educationLevelCodes: ['sd', 'smp', 'sma', 'smk', 'pt'], category: 'Humaniora', isActive: true },
    { id: 'sejarah', name: 'Sejarah', code: 'SEJ', educationLevelCodes: ['smp', 'sma', 'smk'], category: 'Sosial', isActive: true },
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

  // 4. aiConfigurations
  await db.collection('aiConfigurations').doc('default').set(
    {
      ...baseMeta,
      id: 'default',
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      fallbackModel: 'gemini-2.0-flash',
      temperature: 0.5,
      maxOutputTokens: 8192,
      topP: 0.92,
      isActive: true,
    },
    { merge: true },
  );

  // 5. documentTemplates (Starter Public Library)
  const templates = [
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
      usageCount: 128,
      tags: ['Kurikulum Merdeka', 'PBL', 'SMA'],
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
      usageCount: 94,
      tags: ['LKPD', 'Kelompok', 'Eksplorasi'],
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
      usageCount: 152,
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
      usageCount: 87,
      tags: ['Rubrik', 'Proyek', 'Analitik'],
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
      usageCount: 73,
      tags: ['Prota', 'Promes', 'Administrasi'],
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
      usageCount: 115,
      tags: ['RPP', '5M', 'K13'],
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
      usageCount: 104,
      tags: ['Bahan Ajar', 'Handout', 'Materi'],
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
      usageCount: 89,
      tags: ['Laporan', 'Rapor', 'Wali Kelas'],
    },
  ];
  for (const tpl of templates) {
    await db.collection('documentTemplates').doc(tpl.id).set({ ...baseMeta, ...tpl }, { merge: true });
  }

  // 6. curriculumReferences
  await db.collection('curriculumReferences').doc('km-sma-mtk-e').set(
    {
      ...baseMeta,
      id: 'km-sma-mtk-e',
      curriculum: 'kurikulum_merdeka',
      educationLevelCode: 'sma',
      subjectCode: 'MTK',
      phaseOrGrade: 'Fase E (Kelas 10)',
      title: 'Capaian Pembelajaran Matematika Fase E',
      cpOrKi: 'Pada akhir fase E, peserta didik dapat menggeneralisasi sifat-sifat operasi bilangan berpangkat, menerapkan barisan dan deret, menyelesaikan masalah SPLTV, fungsi kuadrat, trigonometri dasar, dan analisis data.',
      elements: [
        { name: 'Bilangan', description: 'Eksponen, logaritma, barisan dan deret aritmetika serta geometri.' },
        { name: 'Aljabar dan Fungsi', description: 'Sistem persamaan linear tiga variabel, pertidaksamaan, fungsi kuadrat dan eksponensial.' },
        { name: 'Analisis Data dan Peluang', description: 'Representasi data, ukuran pemusatan, penyebaran, dan peluang kejadian majemuk.' },
      ],
    },
    { merge: true },
  );

  console.log('Seed completed successfully!');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
