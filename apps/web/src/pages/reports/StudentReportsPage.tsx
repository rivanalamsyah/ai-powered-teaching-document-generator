import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Award,
  CheckCircle2,
  ExternalLink,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { CurriculumCode, EducationLevelCode } from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { documentService } from '@/services/documentService';
import { MetricCard, PageContainer, PageHeader } from '@/components/common/CommonUI';
import { ChartContainer, ScoreDistributionBars } from '@/components/common/Charts';
import { Button, IconButton } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormField, Input, Label, Select, Textarea } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

interface StudentDraftRow {
  localId: string;
  realName: string;
  pseudonym: string;
  finalScore: number;
  masteredCompetencies: string;
  developingCompetencies: string;
  teacherNotes: string;
  generatedDocumentId?: string;
  status: 'pending' | 'generating' | 'done' | 'error';
}

export function StudentReportsPage() {
  const { firebaseUser, userRecord, userProfile } = useAuthStore();

  const [educationLevel, setEducationLevel] = useState<EducationLevelCode>(
    userProfile?.educationLevelCode || 'sma',
  );
  const [curriculum] = useState<CurriculumCode>(
    userProfile?.curriculumPreference || 'kurikulum_merdeka',
  );
  const [subject, setSubject] = useState('');
  const [gradeLevel, setGradeLevel] = useState('Kelas 10');
  const [assessmentPeriod, setAssessmentPeriod] = useState('Akhir Semester Ganjil');
  const [competencyFocus, setCompetencyFocus] = useState('');
  const [kkm, setKkm] = useState(75);
  const [tone, setTone] = useState<'hangat_konstruktif' | 'formal_akademis'>('hangat_konstruktif');

  const [usePseudonymization, setUsePseudonymization] = useState(true);
  const [privacyConsent, setPrivacyConsent] = useState(false);

  const [students, setStudents] = useState<StudentDraftRow[]>([
    {
      localId: 's-1',
      realName: '',
      pseudonym: 'SISWA_01',
      finalScore: 86,
      masteredCompetencies: '',
      developingCompetencies: '',
      teacherNotes: '',
      status: 'pending',
    },
  ]);
  const [batchRunning, setBatchRunning] = useState(false);

  const metrics = useMemo(() => {
    const scores = students.map((s) => Number(s.finalScore) || 0);
    const avg = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    const aboveKkm = scores.filter((s) => s >= kkm).length;
    const completed = students.filter((s) => s.status === 'done').length;
    return { scores, avg, aboveKkm, completed };
  }, [kkm, students]);

  const addStudentRow = () => {
    const nextNum = students.length + 1;
    setStudents((prev) => [
      ...prev,
      {
        localId: `s-${Date.now()}`,
        realName: '',
        pseudonym: `SISWA_${String(nextNum).padStart(2, '0')}`,
        finalScore: 80,
        masteredCompetencies: '',
        developingCompetencies: '',
        teacherNotes: '',
        status: 'pending',
      },
    ]);
  };

  const updateRow = (localId: string, patch: Partial<StudentDraftRow>) => {
    setStudents((prev) => prev.map((s) => (s.localId === localId ? { ...s, ...patch } : s)));
  };

  const removeRow = (localId: string) => {
    setStudents((prev) => prev.filter((s) => s.localId !== localId));
  };

  const generateRowReport = async (row: StudentDraftRow) => {
    if (!privacyConsent) {
      toast.error('Centang persetujuan privasi data siswa sebelum memproses dengan AI.');
      return;
    }
    if (!subject.trim() || row.masteredCompetencies.trim().length < 5) {
      toast.error('Lengkapi mata pelajaran dan kekuatan/kompetensi siswa minimal 5 karakter.');
      return;
    }

    updateRow(row.localId, { status: 'generating' });
    try {
      const safeNameForAI = usePseudonymization ? row.pseudonym : row.realName.trim() || row.pseudonym;

      const res = await documentService.generateDocument({
        moduleType: 'student-report',
        payload: {
          institutionName: userProfile?.institutionName || 'Satuan Pendidikan',
          authorName: userRecord?.displayName || firebaseUser?.displayName || 'Pendidik',
          educationLevel,
          subject: subject.trim(),
          gradeLevel: gradeLevel.trim(),
          curriculum,
          academicYear: '2026/2027',
          semester: 'Ganjil',
          topic: `${assessmentPeriod} — ${competencyFocus || subject}`,
          timeAllocation: assessmentPeriod,
          language: 'id',
          studentName: safeNameForAI,
          isPseudonymized: usePseudonymization,
          assessmentPeriod,
          competencyFocus,
          finalScore: Number(row.finalScore),
          kkm: Number(kkm),
          masteredCompetencies: row.masteredCompetencies.trim(),
          developingCompetencies: row.developingCompetencies.trim(),
          attitudeHighlights: row.teacherNotes.trim() || 'Menunjukkan sikap belajar yang baik dan kooperatif',
          teacherNotes: row.teacherNotes.trim(),
          tone,
        },
      });

      if (usePseudonymization && row.realName.trim() && firebaseUser) {
        const docSnap = await documentService.getDocumentById(res.documentId);
        if (docSnap) {
          const rehydratedTitle = docSnap.title.split(row.pseudonym).join(row.realName.trim());
          const rehydratedHtml = docSnap.htmlContent.split(row.pseudonym).join(row.realName.trim());
          await documentService.saveDocumentContent({
            documentId: docSnap.id,
            ownerId: firebaseUser.uid,
            title: rehydratedTitle,
            htmlContent: rehydratedHtml,
            currentVersion: docSnap.currentVersion,
            createVersionSnapshot: false,
          });
        }
      }

      updateRow(row.localId, { status: 'done', generatedDocumentId: res.documentId });
      toast.success(`Laporan untuk ${row.realName || row.pseudonym} selesai! Silakan tinjau sebelum diekspor.`);
    } catch (err) {
      updateRow(row.localId, { status: 'error' });
      toast.error(err instanceof Error ? err.message : 'Gagal membuat laporan siswa.');
    }
  };

  const handleGenerateAll = async () => {
    if (!privacyConsent) {
      toast.error('Harap setujui pernyataan privasi data siswa terlebih dahulu.');
      return;
    }
    setBatchRunning(true);
    for (const row of students) {
      if (row.status !== 'done') await generateRowReport(row);
    }
    setBatchRunning(false);
  };

  return (
    <PageContainer>
      <PageHeader
        title="Laporan Perkembangan Siswa (Batch & Privacy-First)"
        description="Buat narasi rapor dan laporan capaian belajar banyak siswa dengan pseudonymisasi otomatis dan peninjauan guru."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={addStudentRow}>
              <Plus className="h-4 w-4" />
              Tambah Siswa
            </Button>
            <Button variant="ai" onClick={handleGenerateAll} loading={batchRunning} disabled={!privacyConsent}>
              {!batchRunning && <Sparkles className="h-4 w-4" />}
              Generate Semua ({students.length})
            </Button>
          </div>
        }
      />

      {/* Real-time Batch Summary Metrics & Distribution Chart */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7 grid gap-4 sm:grid-cols-3">
          <MetricCard label="Jumlah Siswa (Batch)" value={students.length} hint="Daftar aktif saat ini" icon={<Users className="h-4 w-4" />} />
          <MetricCard
            label="Rata-rata Nilai"
            value={metrics.avg}
            hint={`${metrics.aboveKkm}/${students.length} tuntas (KKM ${kkm})`}
            icon={<TrendingUp className="h-4 w-4" />}
            accentClass="bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
          />
          <MetricCard
            label="Laporan Selesai"
            value={`${metrics.completed}/${students.length}`}
            hint="Siap ditinjau & ekspor"
            icon={<Award className="h-4 w-4" />}
            accentClass="bg-indigo-500/12 text-indigo-600 dark:text-indigo-400"
          />
        </div>
        <div className="lg:col-span-5">
          <ChartContainer title="Distribusi Nilai Batch" description={`Sebaran skor aktual terhadap KKM ${kkm}`}>
            <ScoreDistributionBars scores={metrics.scores} kkm={kkm} />
          </ChartContainer>
        </div>
      </div>

      {/* Privacy & Consent Banner */}
      <Card className="border-emerald-500/35 bg-emerald-500/5">
        <CardContent className="p-4 sm:p-5 space-y-3">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-foreground">
                Perlindungan Privasi Data Siswa (Pseudonymisasi Otomatis)
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Saat mode pseudonymisasi aktif, nama asli siswa <strong>tidak pernah dikirim ke Google Gemini AI</strong>. AI hanya menerima kode pseudonim (<code>SISWA_01</code>) dan ringkasan capaian, lalu nama asli dikembalikan secara lokal di dokumen Firestore pribadi Anda.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 pt-3 border-t border-emerald-500/20 text-xs">
            <label className="flex items-center gap-2 font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={usePseudonymization}
                onChange={(e) => setUsePseudonymization(e.target.checked)}
                className="accent-emerald-600"
              />
              <Lock className="h-3.5 w-3.5 text-emerald-600" />
              Aktifkan Pseudonymisasi (Disarankan)
            </label>

            <label className="flex items-center gap-2 font-medium cursor-pointer text-foreground">
              <input
                type="checkbox"
                checked={privacyConsent}
                onChange={(e) => setPrivacyConsent(e.target.checked)}
                className="accent-primary"
              />
              Saya menyetujui pemrosesan data capaian belajar & akan meninjau setiap laporan sebelum digunakan. *
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Class Context Config */}
      <Card>
        <CardHeader>
          <CardTitle>Konteks Kelas & Periode Penilaian</CardTitle>
          <CardDescription className="text-xs">Berlaku untuk seluruh siswa dalam daftar batch di bawah ini.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <FormField>
            <Label>Jenjang</Label>
            <Select value={educationLevel} onChange={(e) => setEducationLevel(e.target.value as EducationLevelCode)}>
              <option value="sd">SD / MI</option>
              <option value="smp">SMP / MTs</option>
              <option value="sma">SMA / MA</option>
              <option value="smk">SMK / MAK</option>
              <option value="pt">Perguruan Tinggi</option>
            </Select>
          </FormField>
          <FormField>
            <Label>Mata Pelajaran *</Label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Bahasa Indonesia" />
          </FormField>
          <FormField>
            <Label>Kelas</Label>
            <Input value={gradeLevel} onChange={(e) => setGradeLevel(e.target.value)} placeholder="Kelas 10-A" />
          </FormField>
          <FormField>
            <Label>Periode Penilaian</Label>
            <Input value={assessmentPeriod} onChange={(e) => setAssessmentPeriod(e.target.value)} />
          </FormField>
          <FormField>
            <Label>KKM / KKTP</Label>
            <Input type="number" min={50} max={100} value={kkm} onChange={(e) => setKkm(Number(e.target.value))} />
          </FormField>
          <FormField>
            <Label>Gaya Bahasa Laporan</Label>
            <Select value={tone} onChange={(e) => setTone(e.target.value as typeof tone)}>
              <option value="hangat_konstruktif">Hangat & Konstruktif</option>
              <option value="formal_akademis">Formal Akademis</option>
            </Select>
          </FormField>
          <FormField className="sm:col-span-2 lg:col-span-3">
            <Label>Fokus Kompetensi Periode Ini</Label>
            <Input
              value={competencyFocus}
              onChange={(e) => setCompetencyFocus(e.target.value)}
              placeholder="Contoh: Analisis teks eksposisi, presentasi argumentatif, dan penulisan esai"
            />
          </FormField>
        </CardContent>
      </Card>

      {/* Batch Student Rows */}
      <div className="space-y-4">
        {students.map((row, idx) => (
          <Card key={row.localId}>
            <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="font-mono">Siswa #{idx + 1}</Badge>
                <Badge variant="outline" className="font-mono">Pseudonim: {row.pseudonym}</Badge>
                {row.status === 'done' && (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3 w-3" />
                    Siap Ditinjau
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {row.generatedDocumentId && (
                  <Button asChild size="xs" variant="outline">
                    <Link to={`/documents/${row.generatedDocumentId}`}>
                      Tinjau, Edit & Ekspor <ExternalLink className="h-3 w-3" />
                    </Link>
                  </Button>
                )}
                <Button
                  size="xs"
                  variant="ai"
                  onClick={() => generateRowReport(row)}
                  loading={row.status === 'generating'}
                  disabled={!privacyConsent}
                >
                  {row.status !== 'generating' && <Sparkles className="h-3 w-3" />}
                  Generate
                </Button>
                {students.length > 1 && (
                  <IconButton
                    label="Hapus baris siswa"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => removeRow(row.localId)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                )}
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3">
              <FormField>
                <Label>Nama Siswa (Lokal / Opsional)</Label>
                <Input
                  value={row.realName}
                  onChange={(e) => updateRow(row.localId, { realName: e.target.value })}
                  placeholder="Nama asli (tidak dikirim ke AI)"
                />
              </FormField>
              <FormField>
                <Label>Kode Pseudonim</Label>
                <Input
                  value={row.pseudonym}
                  onChange={(e) => updateRow(row.localId, { pseudonym: e.target.value })}
                />
              </FormField>
              <FormField>
                <Label>Hasil Belajar / Nilai (0–100)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={row.finalScore}
                  onChange={(e) => updateRow(row.localId, { finalScore: Number(e.target.value) })}
                />
              </FormField>
              <FormField className="sm:col-span-3">
                <Label>Kekuatan Siswa / Kompetensi yang Dikuasai *</Label>
                <Textarea
                  rows={2}
                  value={row.masteredCompetencies}
                  onChange={(e) => updateRow(row.localId, { masteredCompetencies: e.target.value })}
                  placeholder="Contoh: Sangat teliti dalam menganalisis argumen dan aktif memimpin diskusi kelompok"
                />
              </FormField>
              <FormField className="sm:col-span-2">
                <Label>Area yang Perlu Ditingkatkan</Label>
                <Input
                  value={row.developingCompetencies}
                  onChange={(e) => updateRow(row.localId, { developingCompetencies: e.target.value })}
                  placeholder="Contoh: Perlu meningkatkan manajemen waktu saat tugas tertulis"
                />
              </FormField>
              <FormField>
                <Label>Catatan Guru</Label>
                <Input
                  value={row.teacherNotes}
                  onChange={(e) => updateRow(row.localId, { teacherNotes: e.target.value })}
                  placeholder="Sikap, kehadiran, motivasi..."
                />
              </FormField>
            </CardContent>
          </Card>
        ))}
      </div>
    </PageContainer>
  );
}
