import { getModuleById, type GeneratorModuleId } from '../constants/modules.js';
import type {
  DocumentIdentityBlock,
  DocumentSection,
  NormalizedDocumentModel,
} from '../types/domain.js';
import type {
  AcademicPlannerOutput,
  AssessmentOutput,
  HotsQuestionsOutput,
  LessonPlannerOutput,
  LkpdOutput,
  ModulAjarOutput,
  ProtaPromesOutput,
  QuestionBankOutput,
  QuizOutput,
  RemedialEnrichmentOutput,
  RppOutput,
  RubricOutput,
  StudentReportOutput,
  TeachingJournalOutput,
  TeachingMaterialsOutput,
} from '../schemas/modules/index.js';

function mapLessonPlanner(data: LessonPlannerOutput): DocumentSection[] {
  const sections: DocumentSection[] = [
    { id: 'tujuan', heading: 'Tujuan Pembelajaran', level: 2, numberedList: data.learningObjectives },
    { id: 'prasyarat', heading: 'Pengetahuan Prasyarat', level: 2, bullets: data.prerequisiteKnowledge },
    { id: 'media', heading: 'Media, Alat & Bahan', level: 2, bullets: data.materialsAndMedia },
  ];
  if (data.iceBreaker) {
    sections.push({
      id: 'ice-breaker',
      heading: 'Apersepsi & Ice Breaker',
      level: 2,
      callout: { title: 'Aktivitas Pembuka', content: data.iceBreaker, tone: 'tip' },
    });
  }
  sections.push({
    id: 'skenario',
    heading: 'Skenario & Langkah Pembelajaran',
    level: 2,
    table: {
      caption: 'Rincian Aktivitas Guru dan Peserta Didik',
      headers: ['Tahap', 'Durasi (Menit)', 'Aktivitas Pendidik', 'Aktivitas Peserta Didik'],
      rows: data.stages.map((s) => [
        s.phase,
        String(s.durationMinutes),
        s.teacherActivities.map((a) => `• ${a}`).join('\n'),
        s.studentActivities.map((a) => `• ${a}`).join('\n'),
      ]),
    },
  });
  sections.push({
    id: 'diferensiasi',
    heading: 'Strategi Pembelajaran Berdiferensiasi',
    level: 2,
    table: {
      headers: ['Aspek Diferensiasi', 'Strategi Implementasi'],
      rows: [
        ['Konten', data.differentiation.content],
        ['Proses', data.differentiation.process],
        ['Produk', data.differentiation.product],
      ],
    },
  });
  sections.push({ id: 'formatif', heading: 'Cek Pemahaman Formatif', level: 2, bullets: data.formativeCheck });
  sections.push({ id: 'refleksi', heading: 'Pertanyaan Refleksi', level: 2, numberedList: data.reflectionQuestions });
  return sections;
}

function mapModulAjar(data: ModulAjarOutput): DocumentSection[] {
  const sections: DocumentSection[] = [
    { id: 'kompetensi-awal', heading: 'A. Kompetensi Awal', level: 2, bullets: data.kompetensiAwal },
    {
      id: 'p5',
      heading: 'B. Profil Pelajar Pancasila',
      level: 2,
      table: {
        headers: ['Dimensi', 'Implementasi dalam Pembelajaran'],
        rows: data.profilPelajarPancasila.map((p) => [p.dimensi, p.implementasi]),
      },
    },
    { id: 'sarpras', heading: 'C. Sarana dan Prasarana', level: 2, bullets: data.saranaPrasarana },
    { id: 'cp', heading: 'D. Capaian Pembelajaran (CP)', level: 2, paragraphs: [data.capaianPembelajaran] },
    { id: 'tp', heading: 'E. Tujuan Pembelajaran (TP)', level: 2, numberedList: data.tujuanPembelajaran },
    { id: 'bermakna', heading: 'F. Pemahaman Bermakna', level: 2, bullets: data.pemahamanBermakna },
    { id: 'pemantik', heading: 'G. Pertanyaan Pemantik', level: 2, numberedList: data.pertanyaanPemantik },
    { id: 'persiapan', heading: 'H. Persiapan Pembelajaran', level: 2, bullets: data.persiapanPembelajaran },
  ];
  data.kegiatanPembelajaran.forEach((k) => {
    sections.push({
      id: `pertemuan-${k.pertemuanKe}`,
      heading: `I.${k.pertemuanKe} Kegiatan Pembelajaran — Pertemuan ${k.pertemuanKe} (${k.durasi})`,
      level: 2,
      table: {
        headers: ['Tahap Kegiatan', 'Rincian Aktivitas'],
        rows: [
          ['Pendahuluan', k.pendahuluan.map((x) => `• ${x}`).join('\n')],
          ['Kegiatan Inti', k.kegiatanInti.map((x) => `• ${x}`).join('\n')],
          ['Penutup', k.penutup.map((x) => `• ${x}`).join('\n')],
        ],
      },
    });
  });
  sections.push({
    id: 'asesmen',
    heading: 'J. Asesmen Pembelajaran',
    level: 2,
    table: {
      headers: ['Jenis Asesmen', 'Rencana Pelaksanaan & Instrumen'],
      rows: [
        ['Diagnostik', data.asesmen.diagnostik],
        ['Formatif', data.asesmen.formatif],
        ['Sumatif', data.asesmen.sumatif],
      ],
    },
  });
  sections.push({
    id: 'pengayaan-remedial',
    heading: 'K. Pengayaan dan Remedial',
    level: 2,
    paragraphs: [`Pengayaan: ${data.pengayaanDanRemedial.pengayaan}`, `Remedial: ${data.pengayaanDanRemedial.remedial}`],
  });
  sections.push({
    id: 'refleksi',
    heading: 'L. Refleksi Guru & Peserta Didik',
    level: 2,
    table: {
      headers: ['Refleksi Guru', 'Refleksi Peserta Didik'],
      rows: [[data.refleksi.guru.map((x) => `• ${x}`).join('\n'), data.refleksi.pesertaDidik.map((x) => `• ${x}`).join('\n')]],
    },
  });
  if (data.targetPesertaDidik || data.modelPembelajaran) {
    sections.splice(3, 0, {
      id: 'target-model',
      heading: 'Target Peserta Didik & Model Pembelajaran',
      level: 2,
      bullets: [
        ...(data.targetPesertaDidik ? [`Target Peserta Didik: ${data.targetPesertaDidik}`] : []),
        ...(data.modelPembelajaran ? [`Model Pembelajaran: ${data.modelPembelajaran}`] : []),
      ],
    });
  }
  if (data.lampiran && (data.lampiran.lembarKerjaRingkas || data.lampiran.bahanBacaanRingkas)) {
    sections.push({
      id: 'lampiran',
      heading: 'Lampiran Relevan (LKPD & Bahan Bacaan)',
      level: 2,
      paragraphs: [
        ...(data.lampiran.lembarKerjaRingkas ? [`Ringkasan LKPD: ${data.lampiran.lembarKerjaRingkas}`] : []),
        ...(data.lampiran.bahanBacaanRingkas ? [`Ringkasan Bahan Bacaan: ${data.lampiran.bahanBacaanRingkas}`] : []),
      ],
    });
  }
  if (data.glosarium.length > 0) {
    sections.push({
      id: 'glosarium',
      heading: 'M. Glosarium',
      level: 2,
      table: {
        headers: ['Istilah', 'Definisi'],
        rows: data.glosarium.map((g) => [g.istilah, g.definisi]),
      },
    });
  }
  sections.push({ id: 'daftar-pustaka', heading: 'N. Daftar Pustaka', level: 2, bullets: data.daftarPustaka });
  return sections;
}

function mapRpp(data: RppOutput): DocumentSection[] {
  const sections: DocumentSection[] = [
    { id: 'ki', heading: 'A. Kompetensi Inti (KI)', level: 2, numberedList: data.kompetensiInti },
    { id: 'kd', heading: 'B. Kompetensi Dasar / Capaian', level: 2, numberedList: data.kompetensiDasar },
    { id: 'ipk', heading: 'C. Indikator Pencapaian Kompetensi (IPK)', level: 2, numberedList: data.indikatorPencapaian },
    { id: 'tujuan', heading: 'D. Tujuan Pembelajaran', level: 2, numberedList: data.tujuanPembelajaran },
    {
      id: 'materi',
      heading: 'E. Materi Pembelajaran',
      level: 2,
      table: {
        headers: ['Dimensi Materi', 'Uraian'],
        rows: [
          ['Fakta', data.materiPembelajaran.fakta.join('; ')],
          ['Konsep', data.materiPembelajaran.konsep.join('; ')],
          ['Prinsip', data.materiPembelajaran.prinsip.join('; ')],
          ['Prosedur', data.materiPembelajaran.prosedur.join('; ')],
        ],
      },
    },
    {
      id: 'metode',
      heading: 'F. Pendekatan, Model, Metode & Media Pembelajaran',
      level: 2,
      bullets: [
        `Pendekatan: ${data.pendekatanDanMetode.pendekatan}`,
        `Model: ${data.pendekatanDanMetode.model}`,
        `Metode: ${data.pendekatanDanMetode.metode.join(', ')}`,
        `Media & Sumber Belajar: ${data.pendekatanDanMetode.mediaDanSumber.join(', ')}`,
      ],
    },
    {
      id: 'langkah',
      heading: 'G. Langkah-Langkah Kegiatan Pembelajaran',
      level: 2,
      table: {
        headers: ['Tahap', 'Alokasi Waktu', 'Deskripsi Kegiatan'],
        rows: data.langkahPembelajaran.map((l) => [
          l.tahap,
          l.alokasiWaktu,
          l.deskripsiKegiatan.map((d) => `• ${d}`).join('\n'),
        ]),
      },
    },
    {
      id: 'penilaian',
      heading: 'H. Penilaian Hasil Belajar',
      level: 2,
      table: {
        headers: ['Aspek Penilaian', 'Teknik & Prosedur'],
        rows: [
          ['Sikap', data.penilaian.sikap],
          ['Pengetahuan', data.penilaian.pengetahuan],
          ['Keterampilan', data.penilaian.keterampilan],
        ],
      },
    },
  ];

  if (data.instrumenPenilaian && data.instrumenPenilaian.length > 0) {
    sections.push({
      id: 'instrumen-penilaian',
      heading: 'I. Instrumen Penilaian',
      level: 2,
      table: {
        headers: ['Aspek', 'Teknik', 'Bentuk Instrumen', 'Contoh Butir / Rubrik'],
        rows: data.instrumenPenilaian.map((i) => [
          i.aspek,
          i.teknik,
          i.bentukInstrumen,
          i.contohButirAtauRubrik,
        ]),
      },
    });
  }

  if (data.refleksi) {
    sections.push({
      id: 'refleksi-rpp',
      heading: 'J. Refleksi Pembelajaran',
      level: 2,
      table: {
        headers: ['Refleksi Guru', 'Refleksi Peserta Didik'],
        rows: [
          [
            data.refleksi.guru.map((x) => `• ${x}`).join('\n'),
            data.refleksi.pesertaDidik.map((x) => `• ${x}`).join('\n'),
          ],
        ],
      },
    });
  }

  return sections;
}

function mapLkpd(data: LkpdOutput): DocumentSection[] {
  const sections: DocumentSection[] = [
    {
      id: 'kolom-identitas-siswa',
      heading: 'Identitas Peserta Didik / Kelompok',
      level: 2,
      table: {
        headers: ['Nama Peserta Didik / Anggota Kelompok', 'Kelas / Absen', 'Tanggal Pengerjaan'],
        rows: [
          ['1. ...........................................\n2. ...........................................\n3. ...........................................', '....................', '..... / ..... / 202...'],
        ],
      },
    },
    { id: 'tujuan', heading: 'A. Tujuan Kegiatan', level: 2, bullets: data.tujuanPembelajaran },
    { id: 'petunjuk', heading: 'B. Petunjuk Pengerjaan', level: 2, numberedList: data.petunjukBelajar },
    {
      id: 'info',
      heading: 'C. Informasi / Materi Pendukung',
      level: 2,
      callout: { title: 'Ringkasan Konsep', content: data.informasiPendukung, tone: 'info' },
    },
  ];
  if (data.alatDanBahan.length > 0) {
    sections.push({ id: 'alat', heading: 'D. Alat dan Bahan', level: 2, bullets: data.alatDanBahan });
  }
  data.aktivitas.forEach((a, idx) => {
    sections.push({
      id: `aktivitas-${idx + 1}`,
      heading: `E.${idx + 1} Aktivitas ${idx + 1}: ${a.judulAktivitas}`,
      level: 2,
      paragraphs: [a.instruksi],
      numberedList: [
        ...a.langkahKerja,
        ...a.pertanyaanPanduan.map((q) => `Pertanyaan: ${q}\n   Jawaban: ________________________________________________________________`),
      ],
    });
  });
  if (data.tabelPengamatan) {
    sections.push({
      id: 'tabel-pengamatan',
      heading: `F. ${data.tabelPengamatan.judulTabel}`,
      level: 2,
      table: {
        headers: data.tabelPengamatan.kolom,
        rows: [
          ...data.tabelPengamatan.barisContoh,
          data.tabelPengamatan.kolom.map(() => '....................'),
          data.tabelPengamatan.kolom.map(() => '....................'),
        ],
      },
    });
  }
  sections.push({
    id: 'analisis',
    heading: 'G. Pertanyaan Analisis & Ruang Jawaban',
    level: 2,
    numberedList: data.pertanyaanAnalisis.map(
      (q) => `${q}\n   Jawaban:\n   ________________________________________________________________________\n   ________________________________________________________________________`,
    ),
  });
  sections.push({
    id: 'kesimpulan',
    heading: 'H. Kesimpulan',
    level: 2,
    paragraphs: [
      data.kesimpulanPrompt,
      'Kesimpulan Kelompok/Individu:\n________________________________________________________________________\n________________________________________________________________________',
    ],
  });
  sections.push({
    id: 'refleksi',
    heading: 'I. Refleksi Peserta Didik',
    level: 2,
    bullets: data.refleksiDiri.map((r) => `${r} -> ......................................................`),
  });
  if (data.kriteriaPenilaian && data.kriteriaPenilaian.length > 0) {
    sections.push({
      id: 'kriteria-penilaian',
      heading: 'J. Kriteria Penilaian LKPD',
      level: 2,
      table: {
        headers: ['Aspek Penilaian', 'Indikator Ketercapaian', 'Skor Maksimal'],
        rows: data.kriteriaPenilaian.map((k) => [k.aspek, k.indikator, String(k.skorMaksimal)]),
      },
    });
  }
  return sections;
}

function mapTeachingMaterials(data: TeachingMaterialsOutput): DocumentSection[] {
  const sections: DocumentSection[] = [
    { id: 'pendahuluan', heading: 'Pendahuluan', level: 2, paragraphs: [data.pendahuluan] },
    { id: 'peta-konsep', heading: 'Peta Konsep Materi', level: 2, bullets: data.petaKonsep },
  ];
  data.babMateri.forEach((bab, idx) => {
    sections.push({
      id: `bab-${idx + 1}`,
      heading: `${idx + 1}. ${bab.judulBab}`,
      level: 2,
      paragraphs: [
        ...(bab.subBab && bab.subBab.length > 0 ? [`Sub-bahasan: ${bab.subBab.join(' • ')}`] : []),
        bab.uraian,
      ],
      bullets: bab.poinPenting,
      callout: { title: 'Contoh Kontekstual', content: bab.contohKontekstual, tone: 'tip' },
    });
  });
  if (data.tabelRingkas && data.tabelRingkas.kolom.length > 0) {
    sections.push({
      id: 'tabel-ringkas',
      heading: data.tabelRingkas.judul,
      level: 2,
      table: {
        headers: data.tabelRingkas.kolom,
        rows: data.tabelRingkas.baris,
      },
    });
  }
  if (data.rekomendasiVisual && data.rekomendasiVisual.length > 0) {
    sections.push({
      id: 'rekomendasi-visual',
      heading: 'Rekomendasi Ilustrasi & Visual Pendukung',
      level: 2,
      table: {
        headers: ['Jenis Visual', 'Deskripsi Ilustrasi / Diagram', 'Penempatan'],
        rows: data.rekomendasiVisual.map((v) => [v.jenisVisual, v.deskripsi, v.penempatan]),
      },
    });
  }
  if (data.studiKasus) {
    sections.push({
      id: 'studi-kasus',
      heading: `Studi Kasus: ${data.studiKasus.judul}`,
      level: 2,
      paragraphs: [data.studiKasus.skenario],
      numberedList: data.studiKasus.pertanyaanDiskusi,
    });
  }
  if (data.contohSoalDanPembahasan && data.contohSoalDanPembahasan.length > 0) {
    sections.push({
      id: 'contoh-soal',
      heading: 'Contoh Soal & Pembahasan',
      level: 2,
      table: {
        headers: ['No', 'Soal', 'Pembahasan Langkah demi Langkah', 'Jawaban Akhir'],
        rows: data.contohSoalDanPembahasan.map((c) => [
          String(c.nomor),
          c.soal,
          c.pembahasan,
          c.jawabanAkhir,
        ]),
      },
    });
  }
  if (data.glosarium.length > 0) {
    sections.push({
      id: 'glosarium',
      heading: 'Glosarium Istilah Penting',
      level: 2,
      table: { headers: ['Istilah', 'Penjelasan'], rows: data.glosarium.map((g) => [g.istilah, g.penjelasan]) },
    });
  }
  if (data.latihanMandiri.length > 0) {
    sections.push({
      id: 'latihan',
      heading: 'Latihan Mandiri & Kunci Singkat',
      level: 2,
      table: {
        headers: ['No', 'Pertanyaan', 'Petunjuk / Kunci Jawaban'],
        rows: data.latihanMandiri.map((l) => [String(l.nomor), l.pertanyaan, l.kunciSingkat]),
      },
    });
  }
  sections.push({ id: 'rangkuman', heading: 'Rangkuman', level: 2, bullets: data.rangkuman });
  sections.push({ id: 'referensi', heading: 'Referensi', level: 2, bullets: data.referensi });
  return sections;
}

function mapAssessment(data: AssessmentOutput): DocumentSection[] {
  const sections: DocumentSection[] = [
    { id: 'tujuan', heading: 'Tujuan Asesmen', level: 2, paragraphs: [data.tujuanAsesmen] },
    { id: 'petunjuk', heading: 'Petunjuk Umum Pengerjaan', level: 2, numberedList: data.petunjukUmum },
  ];
  if (data.kisiKisi.length > 0) {
    sections.push({
      id: 'kisi-kisi',
      heading: 'Kisi-Kisi Asesmen',
      level: 2,
      table: {
        headers: ['No', 'Kompetensi', 'Materi Pokok', 'Indikator Soal', 'Level', 'Bentuk', 'Bobot'],
        rows: data.kisiKisi.map((k) => [
          String(k.nomor),
          k.kompetensi,
          k.materiPokok,
          k.indikatorSoal,
          k.levelKognitif,
          k.bentukSoal,
          String(k.bobotSkor),
        ]),
      },
    });
  }
  sections.push({
    id: 'butir-soal',
    heading: 'Naskah Butir Soal',
    level: 2,
    numberedList: data.butirSoal.map((s) => {
      const opsi = s.pilihan && s.pilihan.length > 0 ? `\n   ${s.pilihan.join(' | ')}` : '';
      return `[${s.tipe} • Skor ${s.skorMaksimal}] ${s.pertanyaan}${opsi}`;
    }),
  });
  sections.push({
    id: 'kunci',
    heading: 'Kunci Jawaban & Pembahasan',
    level: 2,
    table: {
      headers: ['No', 'Kunci Jawaban', 'Pembahasan', 'Skor'],
      rows: data.butirSoal.map((s) => [String(s.nomor), s.kunciJawaban, s.pembahasan, String(s.skorMaksimal)]),
    },
  });
  sections.push({
    id: 'penskoran',
    heading: 'Pedoman Penskoran',
    level: 2,
    callout: { title: 'Rumus & Kriteria Nilai', content: data.pedomanPenskoran, tone: 'info' },
  });
  return sections;
}

function mapQuestionBank(data: QuestionBankOutput): DocumentSection[] {
  return [
    { id: 'distribusi', heading: 'Ringkasan Distribusi Bank Soal', level: 2, paragraphs: [data.distribusiRingkas] },
    {
      id: 'tabel-soal',
      heading: 'Daftar Bank Soal Terstruktur',
      level: 2,
      table: {
        headers: ['Kode', 'Sub-Topik', 'Tipe', 'Kesulitan', 'Bloom', 'Pertanyaan & Opsi', 'Kunci', 'Pembahasan', 'Skor'],
        rows: data.daftarSoal.map((q) => [
          q.kodeSoal,
          q.subTopik,
          q.tipe,
          q.tingkatKesulitan,
          q.levelBloom,
          q.pilihan && q.pilihan.length > 0 ? `${q.pertanyaan}\n${q.pilihan.join('\n')}` : q.pertanyaan,
          q.kunciJawaban,
          q.pembahasan,
          String(q.skor),
        ]),
      },
    },
  ];
}

function mapQuiz(data: QuizOutput): DocumentSection[] {
  return [
    {
      id: 'info-kuis',
      heading: 'Informasi & Petunjuk Kuis',
      level: 2,
      callout: {
        title: `Durasi: ${data.durasiMenit} Menit | KKM: ${data.nilaiKelulusan}`,
        content: data.petunjukKuis.join(' • '),
        tone: 'info',
      },
    },
    {
      id: 'soal-kuis',
      heading: 'Daftar Pertanyaan Kuis',
      level: 2,
      numberedList: data.pertanyaan.map((p) => {
        const opts = p.pilihan && p.pilihan.length > 0 ? `\n   ${p.pilihan.join(' | ')}` : '';
        return `(${p.poin} poin) ${p.soal}${opts}`;
      }),
    },
    {
      id: 'kunci-kuis',
      heading: 'Kunci Jawaban & Penjelasan',
      level: 2,
      table: {
        headers: ['No', 'Jawaban Benar', 'Penjelasan Singkat', 'Poin'],
        rows: data.pertanyaan.map((p) => [String(p.nomor), p.jawabanBenar, p.penjelasanSingkat, String(p.poin)]),
      },
    },
    {
      id: 'interpretasi',
      heading: 'Interpretasi Skor',
      level: 2,
      table: {
        headers: ['Rentang Skor', 'Kategori', 'Umpan Balik'],
        rows: data.interpretasiSkor.map((i) => [i.rentang, i.kategori, i.umpanBalik]),
      },
    },
  ];
}

function mapHots(data: HotsQuestionsOutput): DocumentSection[] {
  const sections: DocumentSection[] = [
    { id: 'pengantar', heading: 'Pengantar Paket Soal HOTS', level: 2, paragraphs: [data.pengantarHots] },
  ];
  data.paketSoal.forEach((s) => {
    sections.push({
      id: `hots-${s.nomor}`,
      heading: `Soal HOTS #${s.nomor} (${s.levelBloom} — ${s.tipe})`,
      level: 2,
      callout: { title: 'Stimulus Kontekstual', content: s.stimulus, tone: 'info' },
      paragraphs: [
        `Indikator HOTS: ${s.indikatorHots}`,
        `Pertanyaan: ${s.pertanyaan}`,
        ...(s.pilihan && s.pilihan.length > 0 ? [`Pilihan: ${s.pilihan.join(' | ')}`] : []),
        `Kunci Jawaban: ${s.kunciJawaban}`,
        `Analisis Kognitif: ${s.analisisKognitif}`,
      ],
      table: {
        caption: `Rubrik Penskoran Soal #${s.nomor}`,
        headers: ['Skor', 'Kriteria Jawaban'],
        rows: s.rubrikPenskoran.map((r) => [String(r.skor), r.kriteria]),
      },
    });
  });
  return sections;
}

function mapRubric(data: RubricOutput): DocumentSection[] {
  const levelHeaders = data.skalaPenilaian.map((s) => `${s.label} (${s.rentangSkor})`);
  const sections: DocumentSection[] = [];
  if (data.tujuanPenilaian) {
    sections.push({ id: 'tujuan-rubrik', heading: 'Tujuan Penilaian', level: 2, paragraphs: [data.tujuanPenilaian] });
  }
  sections.push(
    { id: 'deskripsi-tugas', heading: 'Deskripsi Aktivitas / Tugas', level: 2, paragraphs: [data.deskripsiTugas] },
    {
      id: 'matriks-rubrik',
      heading: `Matriks Rubrik ${data.jenisRubrik ? `(${data.jenisRubrik.toUpperCase()} — ` : '('}${data.tipeRubrik.toUpperCase()})`,
      level: 2,
      table: {
        headers: ['Kriteria & Indikator', 'Bobot (%)', ...levelHeaders],
        rows: data.kriteria.map((k) => [
          k.indikator ? `${k.namaKriteria}\nIndikator: ${k.indikator}` : k.namaKriteria,
          `${k.bobotPersen}%`,
          ...data.skalaPenilaian.map((s) => {
            const match = k.deskriptor.find((d) => d.level === s.level);
            return match ? match.deskripsi : '-';
          }),
        ]),
      },
    },
    {
      id: 'konversi',
      heading: 'Perhitungan & Pedoman Konversi Nilai',
      level: 2,
      callout: { title: 'Rumus Perhitungan Nilai Akhir', content: data.pedomanKonversiNilai, tone: 'info' },
    },
  );
  if (data.pedomanInterpretasi && data.pedomanInterpretasi.length > 0) {
    sections.push({
      id: 'interpretasi-nilai',
      heading: 'Pedoman Interpretasi Nilai',
      level: 2,
      table: {
        headers: ['Rentang Nilai', 'Predikat / Kategori', 'Rekomendasi Tindak Lanjut'],
        rows: data.pedomanInterpretasi.map((p) => [p.rentangNilai, p.predikat, p.tindakLanjut]),
      },
    });
  }
  sections.push({ id: 'catatan', heading: 'Catatan Penggunaan untuk Penilai', level: 2, bullets: data.catatanPenilai });
  return sections;
}

function mapAcademicPlanner(data: AcademicPlannerOutput): DocumentSection[] {
  return [
    {
      id: 'ringkasan-jam',
      heading: 'Ringkasan Alokasi Waktu Tahunan',
      level: 2,
      callout: {
        title: `Total Jam Pelajaran Efektif: ${data.totalJamEfektifTahunan} JP`,
        content: data.summary,
        tone: 'info',
      },
    },
    {
      id: 'rincian-bulanan',
      heading: 'Perhitungan Pekan Efektif & Distribusi JP',
      level: 2,
      table: {
        headers: ['Bulan', 'Semester', 'Jml Pekan', 'Tdk Efektif', 'Efektif', 'Total JP', 'Keterangan'],
        rows: data.rincianBulanan.map((b) => [
          b.bulan,
          b.semester,
          String(b.jumlahPekan),
          String(b.pekanTidakEfektif),
          String(b.pekanEfektif),
          String(b.jamPelajaran),
          b.keterangan,
        ]),
      },
    },
    {
      id: 'agenda-evaluasi',
      heading: 'Agenda Evaluasi & Kegiatan Akademik',
      level: 2,
      table: {
        headers: ['Kegiatan', 'Perkiraan Waktu', 'Catatan'],
        rows: data.agendaEvaluasi.map((a) => [a.kegiatan, a.perkiraanWaktu, a.catatan]),
      },
    },
    { id: 'rekomendasi', heading: 'Rekomendasi Pelaksanaan', level: 2, bullets: data.rekomendasiStrategi },
  ];
}

function mapProtaPromes(data: ProtaPromesOutput): DocumentSection[] {
  return [
    {
      id: 'prota',
      heading: 'A. Program Tahunan (PROTA)',
      level: 2,
      table: {
        headers: ['No', 'Semester', 'Unit / Bab', 'Tujuan Pembelajaran', 'Alokasi JP', 'Keterangan'],
        rows: data.programTahunan.map((p) => [
          String(p.nomor),
          p.semester,
          p.unitAtauBab,
          p.tujuanPembelajaran,
          String(p.alokasiJP),
          p.keterangan,
        ]),
      },
    },
    {
      id: 'promes',
      heading: 'B. Program Semester (PROMES)',
      level: 2,
      table: {
        headers: ['Semester', 'Unit / Bab', 'Alokasi JP', 'Bulan', 'Pekan Ke', 'Bentuk Asesmen'],
        rows: data.programSemester.map((p) => [
          p.semester,
          p.unitAtauBab,
          String(p.alokasiJP),
          p.bulanPelaksanaan,
          p.pekanKe,
          p.bentukAsesmen,
        ]),
      },
    },
    {
      id: 'rekap',
      heading: 'C. Rekapitulasi Jam Pelajaran',
      level: 2,
      table: {
        headers: ['JP Semester Ganjil', 'JP Semester Genap', 'Total JP Tahunan', 'Catatan P5 / Projek'],
        rows: [
          [
            String(data.rekapitulasiJP.totalJPGanjil),
            String(data.rekapitulasiJP.totalJPGenap),
            String(data.rekapitulasiJP.totalJPTahunan),
            data.rekapitulasiJP.catatanP5,
          ],
        ],
      },
    },
  ];
}

function mapTeachingJournal(data: TeachingJournalOutput): DocumentSection[] {
  return [
    { id: 'ringkasan', heading: 'Ringkasan Pelaksanaan Pembelajaran', level: 2, paragraphs: [data.ringkasanPelaksanaan] },
    {
      id: 'ketercapaian',
      heading: 'Ketercapaian Tujuan Pembelajaran',
      level: 2,
      callout: {
        title: `Status: ${data.ketercapaianTujuan.status} (${data.ketercapaianTujuan.persentaseEstimasi}%)`,
        content: data.ketercapaianTujuan.uraian,
        tone: 'info',
      },
    },
    { id: 'dinamika', heading: 'Catatan Kehadiran & Dinamika Kelas', level: 2, paragraphs: [data.catatanKehadiranDanDinamika] },
    { id: 'hambatan', heading: 'Analisis Hambatan', level: 2, bullets: data.analisisHambatan },
    { id: 'refleksi', heading: 'Refleksi Pendidik', level: 2, bullets: data.refleksiPendidik },
    {
      id: 'tindak-lanjut',
      heading: 'Rencana Tindak Lanjut',
      level: 2,
      table: {
        headers: ['Tindakan', 'Sasaran', 'Waktu Pelaksanaan'],
        rows: data.rencanaTindakLanjut.map((t) => [t.tindakan, t.sasaran, t.waktuPelaksanaan]),
      },
    },
  ];
}

function mapStudentReport(data: StudentReportOutput): DocumentSection[] {
  const sections: DocumentSection[] = [
    {
      id: 'capaian',
      heading: `Ringkasan Capaian — ${data.namaSiswa}`,
      level: 2,
      callout: {
        title: `Nilai Akhir: ${data.nilaiAkhir} (${data.predikat})`,
        content: data.deskripsiCapaianKompetensi,
        tone: 'info',
      },
    },
  ];
  if (data.deskripsiPerkembangan) {
    sections.push({
      id: 'perkembangan',
      heading: 'Deskripsi Perkembangan Peserta Didik',
      level: 2,
      paragraphs: [data.deskripsiPerkembangan],
    });
  }
  sections.push(
    { id: 'kekuatan', heading: 'Kekuatan Utama Peserta Didik', level: 2, bullets: data.kekuatanUtama },
    { id: 'pengembangan', heading: 'Area yang Perlu Dikembangkan', level: 2, bullets: data.areaPengembangan },
  );
  if (data.rekomendasiPembelajaran && data.rekomendasiPembelajaran.length > 0) {
    sections.push({
      id: 'rekomendasi-pembelajaran',
      heading: 'Rekomendasi Pembelajaran',
      level: 2,
      bullets: data.rekomendasiPembelajaran,
    });
  }
  if (data.rekomendasiRemedial || data.rekomendasiPengayaan) {
    sections.push({
      id: 'remedial-pengayaan',
      heading: 'Rekomendasi Remedial & Pengayaan',
      level: 2,
      paragraphs: [
        ...(data.rekomendasiRemedial ? [`Rekomendasi Remedial: ${data.rekomendasiRemedial}`] : []),
        ...(data.rekomendasiPengayaan ? [`Rekomendasi Pengayaan: ${data.rekomendasiPengayaan}`] : []),
      ],
    });
  }
  sections.push(
    { id: 'wali-kelas', heading: 'Catatan Pendidik / Wali Kelas', level: 2, paragraphs: [data.catatanWaliKelas] },
    { id: 'orang-tua', heading: 'Rekomendasi Kolaborasi Orang Tua', level: 2, bullets: data.rekomendasiUntukOrangTua },
  );
  return sections;
}

function mapRemedialEnrichment(data: RemedialEnrichmentOutput): DocumentSection[] {
  return [
    {
      id: 'analisis',
      heading: 'A. Analisis Ketuntasan Belajar',
      level: 2,
      callout: {
        title: `Ketuntasan Klasikal: ${data.analisisKetuntasan.persentaseKetuntasan}% (${data.analisisKetuntasan.kategoriKlasikal})`,
        content: data.analisisKetuntasan.diagnosisKesulitan.join(' • '),
        tone: 'warning',
      },
    },
    {
      id: 'remedial',
      heading: `B. Program Remedial (${data.programRemedial.bentukLayanan})`,
      level: 2,
      bullets: [
        ...data.programRemedial.strategiPembelajaran.map((s) => `Strategi: ${s}`),
        ...data.programRemedial.langkahPelaksanaan.map((l) => `Langkah: ${l}`),
      ],
      numberedList: data.programRemedial.contohInstrumenTesUlang,
    },
    {
      id: 'pengayaan',
      heading: `C. Program Pengayaan (${data.programPengayaan.fokusPengayaan})`,
      level: 2,
      bullets: data.programPengayaan.aktivitasTantangan,
      paragraphs: [`Produk / Proyek Pengayaan: ${data.programPengayaan.produkAtauProyek}`],
    },
    {
      id: 'monitoring',
      heading: 'D. Tabel Monitoring & Evaluasi',
      level: 2,
      table: {
        headers: ['Kelompok', 'Target Capaian', 'Indikator Keberhasilan', 'Jadwal'],
        rows: data.tabelMonitoring.map((m) => [m.kelompok, m.targetCapaian, m.indikatorKeberhasilan, m.jadwal]),
      },
    },
  ];
}

export function normalizeModuleOutput(
  moduleType: GeneratorModuleId,
  structuredOutput: Record<string, unknown>,
  identity: DocumentIdentityBlock,
): NormalizedDocumentModel {
  const modDef = getModuleById(moduleType);
  const title = typeof structuredOutput.title === 'string' ? structuredOutput.title : `${modDef.shortName} — ${identity.topic}`;
  const summary = typeof structuredOutput.summary === 'string' ? structuredOutput.summary : modDef.description;

  let sections: DocumentSection[] = [];
  switch (moduleType) {
    case 'lesson-planner':
      sections = mapLessonPlanner(structuredOutput as unknown as LessonPlannerOutput);
      break;
    case 'modul-ajar':
      sections = mapModulAjar(structuredOutput as unknown as ModulAjarOutput);
      break;
    case 'rpp':
      sections = mapRpp(structuredOutput as unknown as RppOutput);
      break;
    case 'lkpd':
      sections = mapLkpd(structuredOutput as unknown as LkpdOutput);
      break;
    case 'teaching-materials':
      sections = mapTeachingMaterials(structuredOutput as unknown as TeachingMaterialsOutput);
      break;
    case 'assessment':
      sections = mapAssessment(structuredOutput as unknown as AssessmentOutput);
      break;
    case 'question-bank':
      sections = mapQuestionBank(structuredOutput as unknown as QuestionBankOutput);
      break;
    case 'quiz':
      sections = mapQuiz(structuredOutput as unknown as QuizOutput);
      break;
    case 'hots-questions':
      sections = mapHots(structuredOutput as unknown as HotsQuestionsOutput);
      break;
    case 'rubric':
      sections = mapRubric(structuredOutput as unknown as RubricOutput);
      break;
    case 'academic-planner':
      sections = mapAcademicPlanner(structuredOutput as unknown as AcademicPlannerOutput);
      break;
    case 'prota-promes':
      sections = mapProtaPromes(structuredOutput as unknown as ProtaPromesOutput);
      break;
    case 'teaching-journal':
      sections = mapTeachingJournal(structuredOutput as unknown as TeachingJournalOutput);
      break;
    case 'student-report':
      sections = mapStudentReport(structuredOutput as unknown as StudentReportOutput);
      break;
    case 'remedial-enrichment':
      sections = mapRemedialEnrichment(structuredOutput as unknown as RemedialEnrichmentOutput);
      break;
  }

  return {
    title,
    subtitle: `${modDef.name} • ${identity.subject} (${identity.gradeLevel})`,
    moduleType,
    requiresCover: modDef.requiresCover,
    identity,
    summary,
    sections,
    footerNote: `Dibuat dengan EduDoc AI • ${identity.institutionName} • Tahun Ajaran ${identity.academicYear}`,
    generatedAt: new Date().toISOString(),
  };
}
