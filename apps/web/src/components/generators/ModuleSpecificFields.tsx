import type { GeneratorModuleId } from '@edudoc/shared';
import { Input, Label, Select, Textarea } from '@/components/ui/input';

interface ModuleFieldsProps {
  moduleId: GeneratorModuleId;
  values: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
}

const P5_DIMENSIONS = [
  'Beriman, Bertakwa kepada Tuhan YME, dan Berakhlak Mulia',
  'Berkebinekaan Global',
  'Bergotong Royong',
  'Mandiri',
  'Bernalar Kritis',
  'Kreatif',
];

const QUESTION_TYPE_OPTIONS = [
  { value: 'pilihan_ganda', label: 'Pilihan Ganda' },
  { value: 'multiple_response', label: 'Multiple Response (PG Kompleks)' },
  { value: 'benar_salah', label: 'Benar / Salah' },
  { value: 'menjodohkan', label: 'Menjodohkan' },
  { value: 'isian_singkat', label: 'Isian Singkat' },
  { value: 'esai', label: 'Esai / Uraian' },
  { value: 'studi_kasus', label: 'Studi Kasus' },
  { value: 'hots', label: 'Soal HOTS (C4–C6)' },
  { value: 'berbasis_teks', label: 'Soal Berbasis Teks' },
  { value: 'berbasis_tabel_data', label: 'Soal Berbasis Tabel / Data' },
];

export function getDefaultModuleFields(moduleId: GeneratorModuleId): Record<string, unknown> {
  switch (moduleId) {
    case 'lesson-planner':
      return {
        teachingModel: 'Problem Based Learning (PBL)',
        learningObjectivesCount: 3,
        studentCharacteristics: 'Siswa reguler dengan gaya belajar visual, auditori, dan kinestetik',
        includeDifferentiation: true,
        includeIceBreaker: true,
      };
    case 'modul-ajar':
      return {
        templateFormat: 'standar_kemendikbud',
        fase: 'Fase E',
        elemenCP: '',
        tujuanPembelajaranInput: '',
        profilPelajarPancasila: ['Bernalar Kritis', 'Gotong Royong', 'Kreatif'],
        metodePembelajaran: 'Diskusi kelompok, tanya jawab, presentasi',
        modelPembelajaran: 'Discovery Learning',
        jumlahPertemuan: 2,
        targetPesertaDidik: 'Peserta didik reguler/tipikal dengan gaya belajar beragam',
        kebutuhanKhusus: '',
      };
    case 'rpp':
      return {
        templateRpp: 'rpp_lengkap_k13',
        kompetensiDasar: '',
        tujuanPembelajaranInput: '',
        pendekatanPembelajaran: 'Saintifik (5M)',
        metodePembelajaran: 'Diskusi kelompok, tanya jawab, demonstrasi',
        mediaPembelajaran: 'Slide presentasi, papan tulis, LKPD, video kontekstual',
        jumlahPertemuan: 1,
      };
    case 'lkpd':
      return {
        tujuanPembelajaranInput: '',
        lkpdType: 'observasi',
        difficultyLevel: 'menengah',
        ageLanguageAdaptation: 'remaja_sma_smk',
        workMode: 'kelompok',
        activityCount: 3,
        includeObservationTable: true,
        includeAnswerSpaces: true,
      };
    case 'teaching-materials':
      return {
        tujuanPembelajaranInput: '',
        materialFormat: 'materi_lengkap',
        depthLevel: 'menengah',
        writingStyle: 'komunikatif_ramah',
        materialLength: 'sedang',
        sectionCount: 4,
        additionalReferencesText: '',
        includeCaseStudy: true,
        includePracticeExercises: true,
      };
    case 'assessment':
      return {
        tujuanPembelajaranInput: '',
        assessmentType: 'sumatif',
        evaluationFormat: 'ulangan_harian',
        questionTypes: ['pilihan_ganda', 'esai'],
        totalQuestions: 10,
        difficultyLevel: 'campuran',
        cognitiveLevels: ['C2', 'C3', 'C4'],
        includeBlueprint: true,
        includeScoringGuide: true,
      };
    case 'question-bank':
      return {
        tujuanPembelajaranInput: '',
        questionTypes: ['pilihan_ganda', 'isian_singkat', 'esai'],
        easyCount: 4,
        mediumCount: 4,
        hardCount: 2,
        cognitiveLevels: ['C2', 'C3', 'C4', 'C5'],
        includeExplanations: true,
      };
    case 'quiz':
      return {
        quizFormat: 'pilihan_ganda',
        questionCount: 10,
        durationMinutes: 20,
        passingScore: 75,
      };
    case 'hots-questions':
      return {
        bloomTargets: ['C4', 'C5', 'C6'],
        stimulusType: 'studi_kasus',
        questionFormat: 'campuran',
        questionCount: 5,
      };
    case 'rubric':
      return {
        rubricCategory: 'proyek',
        rubricType: 'analitik',
        performanceTask: '',
        assessmentPurpose: 'Mengukur ketercapaian kompetensi secara objektif dan transparan',
        criteriaHints: '',
        scaleLevels: 4,
        scoreScale: '1-4',
        criteriaCount: 4,
      };
    case 'academic-planner':
      return {
        hoursPerWeek: 4,
        effectiveWeeksGanjil: 18,
        effectiveWeeksGenap: 16,
        specialAgendas: 'PTS, PAS, PAT, Proyek P5, Libur Hari Besar',
      };
    case 'prota-promes':
      return {
        hoursPerWeek: 4,
        effectiveWeeksGanjil: 18,
        effectiveWeeksGenap: 16,
        mainTopicsList: '',
        includeP5Allocation: true,
      };
    case 'teaching-journal':
      return {
        meetingDate: new Date().toISOString().slice(0, 10),
        meetingNumber: 1,
        className: 'X-A',
        attendanceSummary: 'Hadir 30/32 siswa (1 izin, 1 sakit)',
        actualProgress: '',
        classDynamics: '',
        obstacles: '',
      };
    case 'student-report':
      return {
        studentName: '',
        finalScore: 86,
        kkm: 75,
        masteredCompetencies: '',
        developingCompetencies: '',
        attitudeHighlights: 'Aktif berdiskusi, sopan, dan bertanggung jawab',
        tone: 'hangat_konstruktif',
      };
    case 'remedial-enrichment':
      return {
        kkm: 75,
        averageClassScore: 76,
        belowKkmCount: 8,
        aboveKkmCount: 24,
        commonMisconceptions: '',
      };
  }
}

export function ModuleSpecificFields({ moduleId, values, onChange }: ModuleFieldsProps) {
  const toggleArrayItem = (key: string, item: string) => {
    const current = Array.isArray(values[key]) ? (values[key] as string[]) : [];
    const exists = current.includes(item);
    const next = exists ? current.filter((x) => x !== item) : [...current, item];
    if (next.length > 0) onChange(key, next);
  };

  switch (moduleId) {
    case 'lesson-planner':
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Model Pembelajaran</Label>
            <Input value={String(values.teachingModel ?? '')} onChange={(e) => onChange('teachingModel', e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Jumlah Tujuan Pembelajaran</Label>
            <Input type="number" min={1} max={8} value={Number(values.learningObjectivesCount ?? 3)} onChange={(e) => onChange('learningObjectivesCount', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Karakteristik Peserta Didik</Label>
            <Textarea value={String(values.studentCharacteristics ?? '')} onChange={(e) => onChange('studentCharacteristics', e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={Boolean(values.includeDifferentiation)} onChange={(e) => onChange('includeDifferentiation', e.target.checked)} />
            Sertakan strategi pembelajaran berdiferensiasi
          </label>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={Boolean(values.includeIceBreaker)} onChange={(e) => onChange('includeIceBreaker', e.target.checked)} />
            Sertakan aktivitas Ice Breaker / Apersepsi
          </label>
        </div>
      );

    case 'modul-ajar': {
      const selectedP5 = Array.isArray(values.profilPelajarPancasila) ? (values.profilPelajarPancasila as string[]) : [];
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Format / Template Modul Ajar Sekolah</Label>
            <Select value={String(values.templateFormat ?? 'standar_kemendikbud')} onChange={(e) => onChange('templateFormat', e.target.value)}>
              <option value="standar_kemendikbud">Standar Kemendikbudristek (Informasi Umum, Inti, Lampiran)</option>
              <option value="ringkas_praktis">Format Ringkas Praktis (Fokus Kegiatan & Asesmen)</option>
              <option value="lengkap_berdiferensiasi">Format Lengkap + Diferensiasi & KSE</option>
              <option value="smk_tefa">Format SMK / Teaching Factory (TeFa)</option>
              <option value="kustom_sekolah">Format Adaptif / Kustom Sekolah</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Fase Kurikulum Merdeka</Label>
            <Select value={String(values.fase ?? 'Fase E')} onChange={(e) => onChange('fase', e.target.value)}>
              {['Fase A', 'Fase B', 'Fase C', 'Fase D', 'Fase E', 'Fase F'].map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Jumlah Pertemuan</Label>
            <Input type="number" min={1} max={6} value={Number(values.jumlahPertemuan ?? 2)} onChange={(e) => onChange('jumlahPertemuan', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Capaian Pembelajaran (CP) / Elemen CP *</Label>
            <Textarea placeholder="Tuliskan elemen atau rumusan Capaian Pembelajaran yang ditargetkan..." value={String(values.elemenCP ?? '')} onChange={(e) => onChange('elemenCP', e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Tujuan Pembelajaran (Opsional — AI akan melengkapi/merumuskan jika kosong)</Label>
            <Textarea placeholder="Contoh: Peserta didik mampu menganalisis dan menyelesaikan masalah SPLTV kontekstual..." value={String(values.tujuanPembelajaranInput ?? '')} onChange={(e) => onChange('tujuanPembelajaranInput', e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Model Pembelajaran</Label>
            <Input value={String(values.modelPembelajaran ?? '')} onChange={(e) => onChange('modelPembelajaran', e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Metode Pembelajaran</Label>
            <Input value={String(values.metodePembelajaran ?? '')} onChange={(e) => onChange('metodePembelajaran', e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Karakteristik & Target Peserta Didik</Label>
            <Input value={String(values.targetPesertaDidik ?? '')} onChange={(e) => onChange('targetPesertaDidik', e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Kebutuhan Khusus Lainnya (Inklusi, Keterbatasan Sarana, Konteks Lokal)</Label>
            <Input placeholder="Contoh: Tanpa proyektor, adaptasi siswa slow learner, konteks pesisir/pertanian..." value={String(values.kebutuhanKhusus ?? '')} onChange={(e) => onChange('kebutuhanKhusus', e.target.value)} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>Dimensi Profil Pelajar Pancasila / Karakter</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {P5_DIMENSIONS.map((dim) => (
                <label key={dim} className="flex items-center gap-2 text-xs rounded-lg border border-border p-2.5 cursor-pointer hover:bg-muted/40">
                  <input type="checkbox" checked={selectedP5.includes(dim)} onChange={() => toggleArrayItem('profilPelajarPancasila', dim)} />
                  <span>{dim}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      );
    }

    case 'rpp':
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Pilihan Template RPP</Label>
            <Select value={String(values.templateRpp ?? 'rpp_lengkap_k13')} onChange={(e) => onChange('templateRpp', e.target.value)}>
              <option value="rpp_lengkap_k13">RPP Lengkap Standar K13 (KI, KD, IPK, Materi, 5M, Instrumen)</option>
              <option value="rpp_1_lembar">RPP 1 Lembar (Ringkas: Tujuan, Kegiatan, Asesmen)</option>
              <option value="rpp_merdeka_adaptif">RPP Adaptif Kurikulum Merdeka</option>
              <option value="rpp_praktikum_smk">RPP Praktikum / Bengkel SMK</option>
              <option value="rps_pertemuan_pt">Rencana Pembelajaran Pertemuan (Perguruan Tinggi)</option>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Kompetensi Dasar (KD) / Capaian Pembelajaran *</Label>
            <Textarea placeholder="Contoh: 3.4 Menganalisis fungsi kuadrat dan penerapannya dalam masalah kontekstual" value={String(values.kompetensiDasar ?? '')} onChange={(e) => onChange('kompetensiDasar', e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Tujuan Pembelajaran (Opsional — AI akan menyusun format ABCD jika kosong)</Label>
            <Textarea placeholder="Tuliskan tujuan pembelajaran spesifik yang ingin dicapai..." value={String(values.tujuanPembelajaranInput ?? '')} onChange={(e) => onChange('tujuanPembelajaranInput', e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Pendekatan Pembelajaran</Label>
            <Input value={String(values.pendekatanPembelajaran ?? '')} onChange={(e) => onChange('pendekatanPembelajaran', e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Jumlah Pertemuan</Label>
            <Input type="number" min={1} max={6} value={Number(values.jumlahPertemuan ?? 1)} onChange={(e) => onChange('jumlahPertemuan', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Metode Pembelajaran</Label>
            <Input value={String(values.metodePembelajaran ?? '')} onChange={(e) => onChange('metodePembelajaran', e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Media & Sumber Pembelajaran</Label>
            <Input placeholder="Contoh: PowerPoint, LKPD, video eksperimen, buku paket kelas X" value={String(values.mediaPembelajaran ?? '')} onChange={(e) => onChange('mediaPembelajaran', e.target.value)} />
          </div>
        </div>
      );

    case 'lkpd':
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Tujuan Pembelajaran / Tujuan Kegiatan</Label>
            <Textarea placeholder="Contoh: Peserta didik mampu mengamati faktor yang memengaruhi laju reaksi dan menyimpulkannya..." value={String(values.tujuanPembelajaranInput ?? '')} onChange={(e) => onChange('tujuanPembelajaranInput', e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Jenis LKPD / Aktivitas</Label>
            <Select value={String(values.lkpdType ?? 'observasi')} onChange={(e) => onChange('lkpdType', e.target.value)}>
              <option value="eksperimen">Eksperimen / Praktikum</option>
              <option value="diskusi">Diskusi Kelompok</option>
              <option value="observasi">Observasi / Pengamatan</option>
              <option value="pemecahan_masalah">Pemecahan Masalah (Problem Solving)</option>
              <option value="proyek">Berbasis Proyek (PjBL)</option>
              <option value="latihan_mandiri">Latihan Mandiri</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Tingkat Kesulitan</Label>
            <Select value={String(values.difficultyLevel ?? 'menengah')} onChange={(e) => onChange('difficultyLevel', e.target.value)}>
              <option value="dasar">Dasar (Terbimbing)</option>
              <option value="menengah">Menengah (Standar)</option>
              <option value="tantangan_hots">Tantangan / HOTS</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Penyesuaian Bahasa Usia Siswa</Label>
            <Select value={String(values.ageLanguageAdaptation ?? 'remaja_sma_smk')} onChange={(e) => onChange('ageLanguageAdaptation', e.target.value)}>
              <option value="anak_sd">Anak SD (Sederhana, Ramah, Konkret)</option>
              <option value="remaja_smp">Remaja SMP (Komunikatif & Eksploratif)</option>
              <option value="remaja_sma_smk">Remaja SMA/SMK (Analitis & Semi-Formal)</option>
              <option value="mahasiswa_dewasa">Mahasiswa / Dewasa (Akademis)</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Mode Pengerjaan</Label>
            <Select value={String(values.workMode ?? 'kelompok')} onChange={(e) => onChange('workMode', e.target.value)}>
              <option value="individu">Individu</option>
              <option value="berpasangan">Berpasangan</option>
              <option value="kelompok">Kelompok</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Jumlah Aktivitas Utama</Label>
            <Input type="number" min={1} max={6} value={Number(values.activityCount ?? 3)} onChange={(e) => onChange('activityCount', Number(e.target.value))} />
          </div>
          <div className="space-y-2 self-end">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={Boolean(values.includeObservationTable)} onChange={(e) => onChange('includeObservationTable', e.target.checked)} />
              Sertakan Tabel Pengamatan Siap Isi
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={Boolean(values.includeAnswerSpaces)} onChange={(e) => onChange('includeAnswerSpaces', e.target.checked)} />
              Sertakan Ruang Jawaban Siap Cetak
            </label>
          </div>
        </div>
      );

    case 'teaching-materials':
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Tujuan Pembelajaran</Label>
            <Textarea placeholder="Contoh: Peserta didik memahami konsep dinamika ekosistem dan mampu menganalisis studi kasus perubahan iklim..." value={String(values.tujuanPembelajaranInput ?? '')} onChange={(e) => onChange('tujuanPembelajaranInput', e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Jenis Bahan Ajar</Label>
            <Select value={String(values.materialFormat ?? 'materi_lengkap')} onChange={(e) => onChange('materialFormat', e.target.value)}>
              <option value="materi_lengkap">1. Materi Pembelajaran Lengkap</option>
              <option value="ringkasan_materi">2. Ringkasan Materi</option>
              <option value="handout">3. Handout Siap Cetak</option>
              <option value="modul_mandiri">4. Modul Belajar Mandiri</option>
              <option value="catatan_guru">5. Catatan Guru</option>
              <option value="panduan_mengajar">6. Panduan Mengajar</option>
              <option value="glosarium">7. Glosarium Istilah</option>
              <option value="studi_kasus">8. Studi Kasus Mendalam</option>
              <option value="contoh_soal_pembahasan">9. Contoh Soal & Pembahasan</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Tingkat Kedalaman Materi</Label>
            <Select value={String(values.depthLevel ?? 'menengah')} onChange={(e) => onChange('depthLevel', e.target.value)}>
              <option value="pengantar">Pengantar / Dasar</option>
              <option value="menengah">Menengah / Standar</option>
              <option value="mendalam">Mendalam / Lanjut</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Gaya Bahasa</Label>
            <Select value={String(values.writingStyle ?? 'komunikatif_ramah')} onChange={(e) => onChange('writingStyle', e.target.value)}>
              <option value="komunikatif_ramah">Komunikatif & Mudah Dipahami</option>
              <option value="akademis_formal">Akademis & Formal</option>
              <option value="praktis_aplikatif">Praktis & Aplikatif</option>
              <option value="naratif_menarik">Naratif & Kontekstual</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Panjang Materi</Label>
            <Select value={String(values.materialLength ?? 'sedang')} onChange={(e) => onChange('materialLength', e.target.value)}>
              <option value="ringkas">Ringkas (1–2 halaman)</option>
              <option value="sedang">Sedang (3–5 halaman)</option>
              <option value="komprehensif">Komprehensif (6+ halaman)</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Jumlah Bab / Bagian</Label>
            <Input type="number" min={2} max={8} value={Number(values.sectionCount ?? 4)} onChange={(e) => onChange('sectionCount', Number(e.target.value))} />
          </div>
          <div className="space-y-2 self-end">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={Boolean(values.includeCaseStudy)} onChange={(e) => onChange('includeCaseStudy', e.target.checked)} />
              Sertakan Studi Kasus Nyata
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={Boolean(values.includePracticeExercises)} onChange={(e) => onChange('includePracticeExercises', e.target.checked)} />
              Sertakan Contoh Soal & Latihan Mandiri
            </label>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Referensi Tambahan (Opsional)</Label>
            <Input placeholder="Contoh: Buku Paket Kemendikbud 2024, Campbell Biology Ed. 12..." value={String(values.additionalReferencesText ?? '')} onChange={(e) => onChange('additionalReferencesText', e.target.value)} />
          </div>
        </div>
      );

    case 'assessment': {
      const selectedTypes = Array.isArray(values.questionTypes) ? (values.questionTypes as string[]) : [];
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Jenis Asesmen</Label>
            <Select value={String(values.assessmentType ?? 'sumatif')} onChange={(e) => onChange('assessmentType', e.target.value)}>
              <option value="diagnostik">Asesmen Diagnostik</option>
              <option value="formatif">Asesmen Formatif</option>
              <option value="sumatif">Asesmen Sumatif</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Total Butir Soal</Label>
            <Input type="number" min={3} max={40} value={Number(values.totalQuestions ?? 10)} onChange={(e) => onChange('totalQuestions', Number(e.target.value))} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>Bentuk Soal</Label>
            <div className="grid gap-2 sm:grid-cols-3">
              {QUESTION_TYPE_OPTIONS.map((opt) => (
                <label key={opt.value} className="flex items-center gap-2 text-xs rounded-lg border border-border p-2 cursor-pointer">
                  <input type="checkbox" checked={selectedTypes.includes(opt.value)} onChange={() => toggleArrayItem('questionTypes', opt.value)} />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={Boolean(values.includeBlueprint)} onChange={(e) => onChange('includeBlueprint', e.target.checked)} />
            Sertakan Kisi-Kisi Asesmen
          </label>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={Boolean(values.includeScoringGuide)} onChange={(e) => onChange('includeScoringGuide', e.target.checked)} />
            Sertakan Pedoman Penskoran
          </label>
        </div>
      );
    }

    case 'question-bank': {
      const selectedTypes = Array.isArray(values.questionTypes) ? (values.questionTypes as string[]) : [];
      return (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Jumlah Soal Mudah</Label>
            <Input type="number" min={0} max={20} value={Number(values.easyCount ?? 4)} onChange={(e) => onChange('easyCount', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label>Jumlah Soal Sedang</Label>
            <Input type="number" min={0} max={20} value={Number(values.mediumCount ?? 4)} onChange={(e) => onChange('mediumCount', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label>Jumlah Soal Sulit</Label>
            <Input type="number" min={0} max={20} value={Number(values.hardCount ?? 2)} onChange={(e) => onChange('hardCount', Number(e.target.value))} />
          </div>
          <div className="space-y-2 sm:col-span-3">
            <Label>Variasi Tipe Soal</Label>
            <div className="grid gap-2 sm:grid-cols-3">
              {QUESTION_TYPE_OPTIONS.map((opt) => (
                <label key={opt.value} className="flex items-center gap-2 text-xs rounded-lg border border-border p-2 cursor-pointer">
                  <input type="checkbox" checked={selectedTypes.includes(opt.value)} onChange={() => toggleArrayItem('questionTypes', opt.value)} />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      );
    }

    case 'quiz':
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Format Kuis</Label>
            <Select value={String(values.quizFormat ?? 'pilihan_ganda')} onChange={(e) => onChange('quizFormat', e.target.value)}>
              <option value="pilihan_ganda">Pilihan Ganda</option>
              <option value="benar_salah">Benar / Salah</option>
              <option value="campuran">Campuran</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Jumlah Pertanyaan</Label>
            <Input type="number" min={3} max={30} value={Number(values.questionCount ?? 10)} onChange={(e) => onChange('questionCount', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label>Durasi Kuis (Menit)</Label>
            <Input type="number" min={5} max={120} value={Number(values.durationMinutes ?? 20)} onChange={(e) => onChange('durationMinutes', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label>Nilai Kelulusan / KKM</Label>
            <Input type="number" min={50} max={100} value={Number(values.passingScore ?? 75)} onChange={(e) => onChange('passingScore', Number(e.target.value))} />
          </div>
        </div>
      );

    case 'hots-questions': {
      const targets = Array.isArray(values.bloomTargets) ? (values.bloomTargets as string[]) : [];
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Jenis Stimulus Kontekstual</Label>
            <Select value={String(values.stimulusType ?? 'studi_kasus')} onChange={(e) => onChange('stimulusType', e.target.value)}>
              <option value="studi_kasus">Studi Kasus Nyata</option>
              <option value="data_dan_tabel">Data & Tabel Statistik</option>
              <option value="fenomena_sehari_hari">Fenomena Sehari-hari</option>
              <option value="artikel_kontekstual">Artikel / Berita Kontekstual</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Bentuk Soal HOTS</Label>
            <Select value={String(values.questionFormat ?? 'campuran')} onChange={(e) => onChange('questionFormat', e.target.value)}>
              <option value="campuran">Campuran (PG & Uraian)</option>
              <option value="pilihan_ganda">Pilihan Ganda HOTS</option>
              <option value="uraian">Uraian Analitis</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Jumlah Soal HOTS</Label>
            <Input type="number" min={2} max={15} value={Number(values.questionCount ?? 5)} onChange={(e) => onChange('questionCount', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label>Target Taksonomi Bloom</Label>
            <div className="flex gap-3 pt-2">
              {(['C4', 'C5', 'C6'] as const).map((lvl) => (
                <label key={lvl} className="flex items-center gap-1.5 text-sm cursor-pointer">
                  <input type="checkbox" checked={targets.includes(lvl)} onChange={() => toggleArrayItem('bloomTargets', lvl)} />
                  <span>{lvl}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      );
    }

    case 'rubric':
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Jenis Rubrik (7 Kategori)</Label>
            <Select value={String(values.rubricCategory ?? 'proyek')} onChange={(e) => onChange('rubricCategory', e.target.value)}>
              <option value="proyek">Rubrik Proyek</option>
              <option value="presentasi">Rubrik Presentasi</option>
              <option value="praktik">Rubrik Praktik / Praktikum</option>
              <option value="diskusi">Rubrik Diskusi</option>
              <option value="keterampilan">Rubrik Keterampilan</option>
              <option value="penulisan">Rubrik Penulisan / Karya Tulis</option>
              <option value="observasi">Rubrik Observasi Sikap / Proses</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Tipe Rubrik</Label>
            <Select value={String(values.rubricType ?? 'analitik')} onChange={(e) => onChange('rubricType', e.target.value)}>
              <option value="analitik">Rubrik Analitik (Per Kriteria + Bobot)</option>
              <option value="holistik">Rubrik Holistik (Menyeluruh)</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Tingkat Pencapaian (3–5 Level)</Label>
            <Input type="number" min={3} max={5} value={Number(values.scaleLevels ?? 4)} onChange={(e) => onChange('scaleLevels', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label>Skala Skor</Label>
            <Select value={String(values.scoreScale ?? '1-4')} onChange={(e) => onChange('scoreScale', e.target.value)}>
              <option value="1-4">Skala 1 – 4</option>
              <option value="1-5">Skala 1 – 5</option>
              <option value="0-100">Skala 0 – 100</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Jumlah Kriteria Penilaian</Label>
            <Input type="number" min={2} max={8} value={Number(values.criteriaCount ?? 4)} onChange={(e) => onChange('criteriaCount', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label>Kriteria yang Diinginkan (Opsional)</Label>
            <Input placeholder="Contoh: Penguasaan Materi, Kreativitas, Kolaborasi" value={String(values.criteriaHints ?? '')} onChange={(e) => onChange('criteriaHints', e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Tujuan Penilaian</Label>
            <Input value={String(values.assessmentPurpose ?? '')} onChange={(e) => onChange('assessmentPurpose', e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Deskripsi Aktivitas / Tugas yang Dinilai *</Label>
            <Textarea placeholder="Contoh: Presentasi proyek penelitian ekosistem sekolah beserta poster ilmiah dan laporan tertulis" value={String(values.performanceTask ?? '')} onChange={(e) => onChange('performanceTask', e.target.value)} />
          </div>
        </div>
      );

    case 'academic-planner':
      return (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Jam Pelajaran / Pekan</Label>
            <Input type="number" min={1} max={24} value={Number(values.hoursPerWeek ?? 4)} onChange={(e) => onChange('hoursPerWeek', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label>Pekan Efektif Ganjil</Label>
            <Input type="number" min={10} max={26} value={Number(values.effectiveWeeksGanjil ?? 18)} onChange={(e) => onChange('effectiveWeeksGanjil', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label>Pekan Efektif Genap</Label>
            <Input type="number" min={10} max={26} value={Number(values.effectiveWeeksGenap ?? 16)} onChange={(e) => onChange('effectiveWeeksGenap', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5 sm:col-span-3">
            <Label>Agenda Khusus / Evaluasi Sekolah</Label>
            <Textarea value={String(values.specialAgendas ?? '')} onChange={(e) => onChange('specialAgendas', e.target.value)} />
          </div>
        </div>
      );

    case 'prota-promes':
      return (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>JP per Pekan</Label>
            <Input type="number" min={1} max={20} value={Number(values.hoursPerWeek ?? 4)} onChange={(e) => onChange('hoursPerWeek', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label>Pekan Efektif Ganjil</Label>
            <Input type="number" min={10} max={24} value={Number(values.effectiveWeeksGanjil ?? 18)} onChange={(e) => onChange('effectiveWeeksGanjil', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label>Pekan Efektif Genap</Label>
            <Input type="number" min={10} max={24} value={Number(values.effectiveWeeksGenap ?? 16)} onChange={(e) => onChange('effectiveWeeksGenap', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5 sm:col-span-3">
            <Label>Daftar Bab / Topik Utama Selama 1 Tahun *</Label>
            <Textarea rows={4} placeholder="Contoh: Bab 1 Eksponen & Logaritma, Bab 2 Barisan & Deret, Bab 3 Vektor, Bab 4 Trigonometri, Bab 5 Statistika, Bab 6 Peluang" value={String(values.mainTopicsList ?? '')} onChange={(e) => onChange('mainTopicsList', e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm sm:col-span-3 cursor-pointer">
            <input type="checkbox" checked={Boolean(values.includeP5Allocation)} onChange={(e) => onChange('includeP5Allocation', e.target.checked)} />
            Sertakan alokasi Projek Penguatan Profil Pelajar Pancasila (P5)
          </label>
        </div>
      );

    case 'teaching-journal':
      return (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Tanggal Pertemuan</Label>
            <Input type="date" value={String(values.meetingDate ?? '')} onChange={(e) => onChange('meetingDate', e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Pertemuan Ke-</Label>
            <Input type="number" min={1} max={100} value={Number(values.meetingNumber ?? 1)} onChange={(e) => onChange('meetingNumber', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label>Kelas / Rombel</Label>
            <Input value={String(values.className ?? '')} onChange={(e) => onChange('className', e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-3">
            <Label>Ringkasan Kehadiran</Label>
            <Input value={String(values.attendanceSummary ?? '')} onChange={(e) => onChange('attendanceSummary', e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-3">
            <Label>Ringkasan Pelaksanaan Aktual di Kelas *</Label>
            <Textarea placeholder="Ceritakan materi yang berhasil disampaikan, metode yang dijalankan, dan respons kelas..." value={String(values.actualProgress ?? '')} onChange={(e) => onChange('actualProgress', e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-3">
            <Label>Dinamika Kelas & Hambatan yang Ditemui</Label>
            <Textarea placeholder="Catatan keaktifan siswa, miskonsepsi, atau kendala waktu/sarana..." value={String(values.obstacles ?? '')} onChange={(e) => onChange('obstacles', e.target.value)} />
          </div>
        </div>
      );

    case 'student-report':
      return (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Nama Peserta Didik *</Label>
            <Input placeholder="Contoh: Ahmad Fauzan" value={String(values.studentName ?? '')} onChange={(e) => onChange('studentName', e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Nilai Akhir (0–100)</Label>
            <Input type="number" min={0} max={100} value={Number(values.finalScore ?? 85)} onChange={(e) => onChange('finalScore', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label>KKM / KKTP</Label>
            <Input type="number" min={50} max={100} value={Number(values.kkm ?? 75)} onChange={(e) => onChange('kkm', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5 sm:col-span-3">
            <Label>Kompetensi yang Sudah Dikuasai dengan Baik *</Label>
            <Textarea placeholder="Contoh: Mampu menganalisis teks eksposisi dan menyajikan argumen logis secara lisan" value={String(values.masteredCompetencies ?? '')} onChange={(e) => onChange('masteredCompetencies', e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-3">
            <Label>Kompetensi yang Perlu Ditingkatkan</Label>
            <Textarea placeholder="Contoh: Perlu ketelitian lebih dalam penggunaan kaidah kebahasaan pada paragraf argumentasi" value={String(values.developingCompetencies ?? '')} onChange={(e) => onChange('developingCompetencies', e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Catatan Sikap / Karakter</Label>
            <Input value={String(values.attitudeHighlights ?? '')} onChange={(e) => onChange('attitudeHighlights', e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Gaya Bahasa Narasi</Label>
            <Select value={String(values.tone ?? 'hangat_konstruktif')} onChange={(e) => onChange('tone', e.target.value)}>
              <option value="hangat_konstruktif">Hangat & Konstruktif</option>
              <option value="formal_akademis">Formal Akademis</option>
            </Select>
          </div>
        </div>
      );

    case 'remedial-enrichment':
      return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label>KKM / KKTP</Label>
            <Input type="number" min={50} max={100} value={Number(values.kkm ?? 75)} onChange={(e) => onChange('kkm', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label>Rata-rata Kelas</Label>
            <Input type="number" min={0} max={100} value={Number(values.averageClassScore ?? 76)} onChange={(e) => onChange('averageClassScore', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label>Siswa Belum Tuntas</Label>
            <Input type="number" min={0} max={200} value={Number(values.belowKkmCount ?? 8)} onChange={(e) => onChange('belowKkmCount', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label>Siswa Sudah Tuntas</Label>
            <Input type="number" min={0} max={200} value={Number(values.aboveKkmCount ?? 24)} onChange={(e) => onChange('aboveKkmCount', Number(e.target.value))} />
          </div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
            <Label>Miskonsepsi / Kesulitan Umum Peserta Didik *</Label>
            <Textarea placeholder="Contoh: Sebagian siswa masih tertukar antara konsep percepatan dan kecepatan serta kesulitan membaca grafik v-t" value={String(values.commonMisconceptions ?? '')} onChange={(e) => onChange('commonMisconceptions', e.target.value)} />
          </div>
        </div>
      );
  }
}
