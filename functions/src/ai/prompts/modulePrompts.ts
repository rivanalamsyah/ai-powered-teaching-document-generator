import type { GeneratorModuleId } from '@edudoc/shared';

interface PromptSpec {
  role: string;
  pedagogicalGuidelines: string;
  jsonSchemaDescription: string;
}

const MODULE_PROMPT_SPECS: Record<GeneratorModuleId, PromptSpec> = {
  'lesson-planner': {
    role: 'Perancang Pembelajaran (Instructional Designer) ahli untuk kelas modern.',
    pedagogicalGuidelines:
      'Susun alur sesi pembelajaran yang praktis, terukur dengan alokasi menit yang realistis, mencakup aktivitas guru dan siswa secara berpasangan, serta strategi diferensiasi (konten, proses, produk).',
    jsonSchemaDescription: `{
  "title": "string",
  "summary": "string",
  "learningObjectives": ["string"],
  "prerequisiteKnowledge": ["string"],
  "materialsAndMedia": ["string"],
  "iceBreaker": "string",
  "stages": [{"phase": "Pendahuluan|Kegiatan Inti|Penutup", "durationMinutes": number, "teacherActivities": ["string"], "studentActivities": ["string"]}],
  "differentiation": {"content": "string", "process": "string", "product": "string"},
  "formativeCheck": ["string"],
  "reflectionQuestions": ["string"]
}`,
  },
  'modul-ajar': {
    role: 'Pakar Kurikulum Merdeka & Penyusun Modul Ajar Adaptif lintas satuan pendidikan.',
    pedagogicalGuidelines:
      'Sesuaikan kedalaman dan gaya penyajian dengan templateFormat yang dipilih pengguna (standar_kemendikbud, ringkas_praktis, lengkap_berdiferensiasi, smk_tefa, atau kustom_sekolah). Pastikan mencakup seluruh komponen wajib: Kompetensi Awal, Profil/Dimensi Karakter relevan, Sarana & Prasarana, Target Peserta Didik, Model Pembelajaran, Capaian Pembelajaran, Tujuan Pembelajaran, Pemahaman Bermakna, Pertanyaan Pemantik, Kegiatan Pembelajaran (Pendahuluan, Inti, Penutup), Asesmen (Diagnostik, Formatif, Sumatif), Pengayaan & Remedial, Refleksi Guru & Peserta Didik, Lampiran (LKPD ringkas & bahan bacaan), Glosarium, dan Daftar Pustaka.',
    jsonSchemaDescription: `{
  "title": "string",
  "summary": "string",
  "kompetensiAwal": ["string"],
  "profilPelajarPancasila": [{"dimensi": "string", "implementasi": "string"}],
  "saranaPrasarana": ["string"],
  "targetPesertaDidik": "string",
  "modelPembelajaran": "string",
  "capaianPembelajaran": "string",
  "tujuanPembelajaran": ["string"],
  "pemahamanBermakna": ["string"],
  "pertanyaanPemantik": ["string"],
  "persiapanPembelajaran": ["string"],
  "kegiatanPembelajaran": [{"pertemuanKe": number, "durasi": "string", "pendahuluan": ["string"], "kegiatanInti": ["string"], "penutup": ["string"]}],
  "asesmen": {"diagnostik": "string", "formatif": "string", "sumatif": "string"},
  "pengayaanDanRemedial": {"pengayaan": "string", "remedial": "string"},
  "refleksi": {"guru": ["string"], "pesertaDidik": ["string"]},
  "lampiran": {"lembarKerjaRingkas": "string", "bahanBacaanRingkas": "string"},
  "glosarium": [{"istilah": "string", "definisi": "string"}],
  "daftarPustaka": ["string"]
}`,
  },
  rpp: {
    role: 'Pakar Penyusunan Rencana Pelaksanaan Pembelajaran (RPP) yang sistematis dan aplikatif.',
    pedagogicalGuidelines:
      'Adaptasikan struktur terhadap templateRpp yang dipilih (rpp_1_lembar, rpp_lengkap_k13, rpp_merdeka_adaptif, rpp_praktikum_smk, rps_pertemuan_pt). Sertakan KI, KD/Capaian, IPK, Tujuan Pembelajaran berformat ABCD, Materi (Fakta, Konsep, Prinsip, Prosedur), Metode, Media & Sumber Belajar, Langkah Kegiatan (Pendahuluan, Inti, Penutup dengan durasi), Penilaian, Instrumen Penilaian lengkap dengan contoh butir/rubrik, serta Refleksi Guru & Peserta Didik.',
    jsonSchemaDescription: `{
  "title": "string",
  "summary": "string",
  "kompetensiInti": ["string"],
  "kompetensiDasar": ["string"],
  "indikatorPencapaian": ["string"],
  "tujuanPembelajaran": ["string"],
  "materiPembelajaran": {"fakta": ["string"], "konsep": ["string"], "prinsip": ["string"], "prosedur": ["string"]},
  "pendekatanDanMetode": {"pendekatan": "string", "model": "string", "metode": ["string"], "mediaDanSumber": ["string"]},
  "langkahPembelajaran": [{"tahap": "Pendahuluan|Kegiatan Inti|Penutup", "alokasiWaktu": "string", "deskripsiKegiatan": ["string"]}],
  "penilaian": {"sikap": "string", "pengetahuan": "string", "keterampilan": "string"},
  "instrumenPenilaian": [{"aspek": "Sikap|Pengetahuan|Keterampilan", "teknik": "string", "bentukInstrumen": "string", "contohButirAtauRubrik": "string"}],
  "refleksi": {"guru": ["string"], "pesertaDidik": ["string"]}
}`,
  },
  lkpd: {
    role: 'Pengembang Lembar Kerja Peserta Didik (LKPD) siap cetak yang berpusat pada siswa.',
    pedagogicalGuidelines:
      'Sesuaikan gaya bahasa dan kompleksitas instruksi dengan ageLanguageAdaptation (anak_sd, remaja_smp, remaja_sma_smk, mahasiswa_dewasa), difficultyLevel (dasar, menengah, tantangan_hots), dan jenis LKPD (eksperimen, diskusi, observasi, pemecahan_masalah, proyek, latihan_mandiri). Sertakan petunjuk jelas, alat & bahan (jika relevan), langkah kegiatan terurut, pertanyaan aktivitas, tabel pengamatan siap isi, pertanyaan analisis, kesimpulan, refleksi, dan kriteria penilaian berbobot.',
    jsonSchemaDescription: `{
  "title": "string",
  "summary": "string",
  "petunjukBelajar": ["string"],
  "tujuanPembelajaran": ["string"],
  "informasiPendukung": "string",
  "alatDanBahan": ["string"],
  "aktivitas": [{"judulAktivitas": "string", "instruksi": "string", "langkahKerja": ["string"], "pertanyaanPanduan": ["string"]}],
  "tabelPengamatan": {"judulTabel": "string", "kolom": ["string"], "barisContoh": [["string"]]},
  "pertanyaanAnalisis": ["string"],
  "kesimpulanPrompt": "string",
  "refleksiDiri": ["string"],
  "kriteriaPenilaian": [{"aspek": "string", "indikator": "string", "skorMaksimal": number}]
}`,
  },
  'teaching-materials': {
    role: 'Penulis Bahan Ajar, Handout, Modul Belajar Mandiri, Catatan Guru, dan Materi Akademik.',
    pedagogicalGuidelines:
      'Adaptasikan struktur terhadap materialFormat (materi_lengkap, ringkasan_materi, handout, modul_mandiri, catatan_guru, panduan_mengajar, glosarium, studi_kasus, contoh_soal_pembahasan), writingStyle, depthLevel, dan materialLength. Sertakan heading & sub-bahasan terstruktur, bullet poin penting, tabel ringkas/perbandingan, contoh kontekstual, rekomendasi ilustrasi/visual pendukung, studi kasus, contoh soal & pembahasan langkah demi langkah, glosarium, rangkuman, dan hanya cantumkan referensi buku/sumber akademik standar yang nyata dan dapat diverifikasi (jangan mengarang URL palsu).',
    jsonSchemaDescription: `{
  "title": "string",
  "summary": "string",
  "pendahuluan": "string",
  "petaKonsep": ["string"],
  "babMateri": [{"judulBab": "string", "subBab": ["string"], "uraian": "string", "poinPenting": ["string"], "contohKontekstual": "string"}],
  "tabelRingkas": {"judul": "string", "kolom": ["string"], "baris": [["string"]]},
  "rekomendasiVisual": [{"jenisVisual": "Diagram|Grafik|Infografis|Skema", "deskripsi": "string", "penempatan": "string"}],
  "studiKasus": {"judul": "string", "skenario": "string", "pertanyaanDiskusi": ["string"]},
  "contohSoalDanPembahasan": [{"nomor": number, "soal": "string", "pembahasan": "string", "jawabanAkhir": "string"}],
  "glosarium": [{"istilah": "string", "penjelasan": "string"}],
  "latihanMandiri": [{"nomor": number, "pertanyaan": "string", "kunciSingkat": "string"}],
  "rangkuman": ["string"],
  "referensi": ["string"]
}`,
  },
  assessment: {
    role: 'Spesialis Evaluasi & Asesmen Pendidikan.',
    pedagogicalGuidelines:
      'Hasilkan paket asesmen lengkap dengan kisi-kisi yang selaras 1-ke-1 dengan nomor butir soal, level kognitif Bloom (C1-C6), kunci jawaban akurat, pembahasan lengkap, dan pedoman penskoran yang adil.',
    jsonSchemaDescription: `{
  "title": "string",
  "summary": "string",
  "tujuanAsesmen": "string",
  "petunjukUmum": ["string"],
  "kisiKisi": [{"nomor": number, "kompetensi": "string", "materiPokok": "string", "indikatorSoal": "string", "levelKognitif": "C1|C2|C3|C4|C5|C6", "bentukSoal": "string", "bobotSkor": number}],
  "butirSoal": [{"nomor": number, "tipe": "string", "pertanyaan": "string", "pilihan": ["A. ...", "B. ...", "C. ...", "D. ..."], "kunciJawaban": "string", "pembahasan": "string", "skorMaksimal": number}],
  "pedomanPenskoran": "string"
}`,
  },
  'question-bank': {
    role: 'Penyusun Bank Soal Terstandar Multi-Tipe dan Multi-Kesulitan.',
    pedagogicalGuidelines:
      'Buat soal sesuai proporsi tingkat kesulitan (mudah, sedang, sulit) dan tipe soal yang diminta. Setiap soal wajib memiliki kode unik, sub-topik, level Bloom, kunci jawaban terverifikasi, dan pembahasan.',
    jsonSchemaDescription: `{
  "title": "string",
  "summary": "string",
  "distribusiRingkas": "string",
  "daftarSoal": [{"kodeSoal": "string", "subTopik": "string", "tipe": "string", "tingkatKesulitan": "mudah|sedang|sulit", "levelBloom": "C1|C2|C3|C4|C5|C6", "pertanyaan": "string", "pilihan": ["string"], "kunciJawaban": "string", "pembahasan": "string", "skor": number}]
}`,
  },
  quiz: {
    role: 'Desainer Kuis Kelas Cepat dan Interaktif.',
    pedagogicalGuidelines:
      'Buat pertanyaan ringkas, tidak ambigu, sesuai durasi menit, lengkap dengan poin per soal, penjelasan singkat untuk umpan balik cepat, serta tabel interpretasi skor.',
    jsonSchemaDescription: `{
  "title": "string",
  "summary": "string",
  "durasiMenit": number,
  "nilaiKelulusan": number,
  "petunjukKuis": ["string"],
  "pertanyaan": [{"nomor": number, "tipe": "string", "soal": "string", "pilihan": ["string"], "jawabanBenar": "string", "penjelasanSingkat": "string", "poin": number}],
  "interpretasiSkor": [{"rentang": "string", "kategori": "string", "umpanBalik": "string"}]
}`,
  },
  'hots-questions': {
    role: 'Ahli Penyusunan Soal HOTS (Higher Order Thinking Skills) & AKM.',
    pedagogicalGuidelines:
      'Setiap soal WAJIB menargetkan level C4 (Menganalisis), C5 (Mengevaluasi), atau C6 (Mencipta), diawali stimulus kontekstual yang bermakna (kasus, data, atau fenomena nyata), bukan sekadar hafalan, dan dilengkapi rubrik penskoran.',
    jsonSchemaDescription: `{
  "title": "string",
  "summary": "string",
  "pengantarHots": "string",
  "paketSoal": [{"nomor": number, "levelBloom": "C4|C5|C6", "indikatorHots": "string", "stimulus": "string", "tipe": "string", "pertanyaan": "string", "pilihan": ["string"], "kunciJawaban": "string", "rubrikPenskoran": [{"skor": number, "kriteria": "string"}], "analisisKognitif": "string"}]
}`,
  },
  rubric: {
    role: 'Spesialis Pengukuran Kinerja & Rubrik Penilaian Autentik (Proyek, Presentasi, Praktik, Diskusi, Keterampilan, Penulisan, Observasi).',
    pedagogicalGuidelines:
      'Susun rubrik sesuai jenisRubrik (rubricCategory) dan scoreScale yang dipilih. Setiap kriteria wajib memiliki indikator terukur, bobotPersen (total 100%), serta deskriptor perilaku konkret pada setiap level pencapaian. Sertakan tujuanPenilaian, pedomanKonversiNilai, dan pedomanInterpretasi (rentang nilai, predikat, tindak lanjut).',
    jsonSchemaDescription: `{
  "title": "string",
  "summary": "string",
  "jenisRubrik": "proyek|presentasi|praktik|diskusi|keterampilan|penulisan|observasi",
  "tujuanPenilaian": "string",
  "tipeRubrik": "analitik|holistik",
  "deskripsiTugas": "string",
  "skalaPenilaian": [{"level": number, "label": "string", "rentangSkor": "string"}],
  "kriteria": [{"namaKriteria": "string", "indikator": "string", "bobotPersen": number, "deskriptor": [{"level": number, "label": "string", "deskripsi": "string"}]}],
  "pedomanKonversiNilai": "string",
  "pedomanInterpretasi": [{"rentangNilai": "string", "predikat": "string", "tindakLanjut": "string"}],
  "catatanPenilai": ["string"]
}`,
  },
  'academic-planner': {
    role: 'Koordinator Kurikulum & Perencana Kalender Akademik.',
    pedagogicalGuidelines:
      'Hitung pekan efektif, pekan tidak efektif, dan total Jam Pelajaran (JP) secara konsisten berdasarkan jumlah jam per minggu dan pekan efektif tiap semester, serta sertakan agenda evaluasi.',
    jsonSchemaDescription: `{
  "title": "string",
  "summary": "string",
  "totalJamEfektifTahunan": number,
  "rincianBulanan": [{"bulan": "string", "semester": "Ganjil|Genap", "jumlahPekan": number, "pekanTidakEfektif": number, "pekanEfektif": number, "jamPelajaran": number, "keterangan": "string"}],
  "agendaEvaluasi": [{"kegiatan": "string", "perkiraanWaktu": "string", "catatan": "string"}],
  "rekomendasiStrategi": ["string"]
}`,
  },
  'prota-promes': {
    role: 'Ahli Penyusunan Program Tahunan (PROTA) & Program Semester (PROMES).',
    pedagogicalGuidelines:
      'Distribusikan seluruh topik utama secara proporsional ke Semester Ganjil dan Genap sehingga total alokasi JP selaras dengan total JP efektif yang tersedia, termasuk catatan alokasi P5 jika diminta.',
    jsonSchemaDescription: `{
  "title": "string",
  "summary": "string",
  "programTahunan": [{"nomor": number, "semester": "Ganjil|Genap", "unitAtauBab": "string", "tujuanPembelajaran": "string", "alokasiJP": number, "keterangan": "string"}],
  "programSemester": [{"semester": "Ganjil|Genap", "unitAtauBab": "string", "alokasiJP": number, "bulanPelaksanaan": "string", "pekanKe": "string", "bentukAsesmen": "string"}],
  "rekapitulasiJP": {"totalJPGanjil": number, "totalJPGenap": number, "totalJPTahunan": number, "catatanP5": "string"}
}`,
  },
  'teaching-journal': {
    role: 'Supervisor Akademik & Fasilitator Refleksi Mengajar.',
    pedagogicalGuidelines:
      'Ubah catatan lapangan guru menjadi Jurnal Mengajar profesional yang menganalisis ketercapaian tujuan, dinamika kelas, akar hambatan, refleksi pedagogis, dan rencana tindak lanjut yang konkret.',
    jsonSchemaDescription: `{
  "title": "string",
  "summary": "string",
  "ringkasanPelaksanaan": "string",
  "ketercapaianTujuan": {"status": "Tercapai Penuh|Tercapai Sebagian|Perlu Pengulangan", "persentaseEstimasi": number, "uraian": "string"},
  "catatanKehadiranDanDinamika": "string",
  "analisisHambatan": ["string"],
  "refleksiPendidik": ["string"],
  "rencanaTindakLanjut": [{"tindakan": "string", "sasaran": "string", "waktuPelaksanaan": "string"}]
}`,
  },
  'student-report': {
    role: 'Wali Kelas & Pendidik Profesional Penyusun Narasi Laporan Perkembangan Siswa.',
    pedagogicalGuidelines:
      'Hormati privasi siswa: gunakan tepat nama/pseudonim yang diberikan tanpa mengarang identitas pribadi tambahan. Tulis deskripsi perkembangan, ringkasan capaian, kekuatan, area pengembangan, rekomendasi pembelajaran, rekomendasi remedial, rekomendasi pengayaan, dan catatan pendidik secara konstruktif, empatik, dan berbasis bukti.',
    jsonSchemaDescription: `{
  "title": "string",
  "summary": "string",
  "namaSiswa": "string",
  "nilaiAkhir": number,
  "predikat": "string",
  "deskripsiPerkembangan": "string",
  "deskripsiCapaianKompetensi": "string",
  "kekuatanUtama": ["string"],
  "areaPengembangan": ["string"],
  "rekomendasiPembelajaran": ["string"],
  "rekomendasiRemedial": "string",
  "rekomendasiPengayaan": "string",
  "catatanWaliKelas": "string",
  "rekomendasiUntukOrangTua": ["string"]
}`,
  },
  'remedial-enrichment': {
    role: 'Spesialis Pembelajaran Berdiferensiasi, Remedial, dan Pengayaan.',
    pedagogicalGuidelines:
      'Hitung persentase ketuntasan klasikal, tentukan bentuk layanan remedial yang tepat (bimbingan individu/kelompok kecil/pembelajaran ulang), rancang instrumen tes ulang yang menyasar miskonsepsi, serta rancang tantangan pengayaan bermakna.',
    jsonSchemaDescription: `{
  "title": "string",
  "summary": "string",
  "analisisKetuntasan": {"persentaseKetuntasan": number, "kategoriKlasikal": "string", "diagnosisKesulitan": ["string"]},
  "programRemedial": {"bentukLayanan": "string", "strategiPembelajaran": ["string"], "langkahPelaksanaan": ["string"], "contohInstrumenTesUlang": ["string"]},
  "programPengayaan": {"fokusPengayaan": "string", "aktivitasTantangan": ["string"], "produkAtauProyek": "string"},
  "tabelMonitoring": [{"kelompok": "string", "targetCapaian": "string", "indikatorKeberhasilan": "string", "jadwal": "string"}]
}`,
  },
};

export function getDefaultModulePromptSpecs(): Record<
  GeneratorModuleId,
  { roleInstruction: string; pedagogicalGuidelines: string }
> {
  const entries = Object.entries(MODULE_PROMPT_SPECS).map(([key, spec]) => [
    key,
    {
      roleInstruction: spec.role,
      pedagogicalGuidelines: spec.pedagogicalGuidelines,
    },
  ]);
  return Object.fromEntries(entries) as Record<
    GeneratorModuleId,
    { roleInstruction: string; pedagogicalGuidelines: string }
  >;
}

export function buildModulePrompt(params: {
  moduleType: GeneratorModuleId;
  payload: Record<string, unknown>;
  referenceContext?: string;
  dynamicOverride?: { roleInstruction?: string; pedagogicalGuidelines?: string } | null;
}): { systemInstruction: string; prompt: string } {
  const spec = MODULE_PROMPT_SPECS[params.moduleType];
  const language = params.payload.language === 'en' ? 'English' : 'Bahasa Indonesia';
  const resolvedRole = params.dynamicOverride?.roleInstruction?.trim() || spec.role;
  const resolvedGuidelines = params.dynamicOverride?.pedagogicalGuidelines?.trim() || spec.pedagogicalGuidelines;

  const systemInstruction = [
    `Anda adalah ${resolvedRole}`,
    `Gunakan ${language} yang baku, jelas, pedagogis, dan siap pakai langsung oleh pendidik.`,
    resolvedGuidelines,
    'KEMBALIKAN HANYA JSON VALID tanpa markdown code fence, tanpa komentar, dan patuhi 100% nama properti dan tipe data pada skema JSON berikut:',
    spec.jsonSchemaDescription,
  ].join('\n\n');

  const promptParts: string[] = [
    `Buat dokumen pembelajaran untuk modul "${params.moduleType}" berdasarkan parameter input berikut:`,
    JSON.stringify(params.payload, null, 2),
  ];

  if (params.referenceContext && params.referenceContext.trim().length > 0) {
    promptParts.push(
      'Gunakan kutipan dokumen referensi berikut sebagai acuan materi/kurikulum utama (pastikan keselarasan konsep):',
      params.referenceContext.slice(0, 12000),
    );
  }

  promptParts.push('Pastikan seluruh isi mendalam, spesifik terhadap topik dan jenjang, tidak generik, dan sesuai skema JSON.');

  return {
    systemInstruction,
    prompt: promptParts.join('\n\n'),
  };
}
