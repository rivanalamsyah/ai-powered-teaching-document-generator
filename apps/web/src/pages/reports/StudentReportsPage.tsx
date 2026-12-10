import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { CurriculumCode, EducationLevelCode } from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { documentService } from '@/services/documentService';
import { PageHeader } from '@/components/common/CommonUI';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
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

  // Shared class/period metadata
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

  // Privacy-First Controls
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
      // PRIVACY GUARANTEE: When pseudonymization is ON, realName is NEVER sent to Gemini AI!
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

      // Local-only re-hydration of real name inside user's own Firestore doc if provided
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
      if (row.status !== 'done') {
        await generateRowReport(row);
      }
    }
    setBatchRunning(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Student Report Generator (Batch & Privacy-First)"
        description="Buat laporan perkembangan banyak siswa secara terstruktur dengan pseudonymisasi otomatis dan peninjauan guru sebelum ekspor DOCX/PDF."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={addStudentRow}>
              <Plus className="h-4 w-4" />
              Tambah Siswa
            </Button>
            <Button onClick={handleGenerateAll} disabled={batchRunning || !privacyConsent}>
              {batchRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Generate Semua ({students.length})
            </Button>
          </div>
        }
      />

      {/* Privacy & Consent Banner */}
      <Card className="border-emerald-500/40 bg-emerald-500/5">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-foreground">
                Perlindungan Privasi Data Siswa (Pseudonymisasi Otomatis)
              </p>
              <p className="text-muted-foreground">
                Saat mode pseudonymisasi aktif, nama asli siswa <strong>tidak pernah dikirim ke Google Gemini AI</strong>. AI hanya menerima kode pseudonim (mis. <code>SISWA_01</code>) dan ringkasan capaian. Nama asli dikembalikan secara lokal hanya pada dokumen pribadi Anda di Firestore untuk ditinjau dan disunting sebelum dicetak/ekspor.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 pt-2 border-t border-border text-xs">
            <label className="flex items-center gap-2 font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={usePseudonymization}
                onChange={(e) => setUsePseudonymization(e.target.checked)}
              />
              <Lock className="h-3.5 w-3.5 text-emerald-600" />
              Aktifkan Pseudonymisasi (Disarankan)
            </label>

            <label className="flex items-center gap-2 font-medium cursor-pointer text-foreground">
              <input
                type="checkbox"
                checked={privacyConsent}
                onChange={(e) => setPrivacyConsent(e.target.checked)}
              />
              Saya menyetujui pemrosesan data capaian belajar & akan meninjau setiap laporan sebelum digunakan. *
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Class & Assessment Period Config */}
      <Card>
        <CardHeader>
          <CardTitle>Konteks Kelas & Periode Penilaian</CardTitle>
          <CardDescription>Berlaku untuk seluruh siswa dalam daftar batch di bawah ini.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1">
            <Label>Jenjang</Label>
            <Select value={educationLevel} onChange={(e) => setEducationLevel(e.target.value as EducationLevelCode)}>
              <option value="sd">SD / MI</option>
              <option value="smp">SMP / MTs</option>
              <option value="sma">SMA / MA</option>
              <option value="smk">SMK / MAK</option>
              <option value="pt">Perguruan Tinggi</option>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Mata Pelajaran *</Label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Bahasa Indonesia" />
          </div>
          <div className="space-y-1">
            <Label>Kelas</Label>
            <Input value={gradeLevel} onChange={(e) => setGradeLevel(e.target.value)} placeholder="Kelas 10-A" />
          </div>
          <div className="space-y-1">
            <Label>Periode Penilaian</Label>
            <Input value={assessmentPeriod} onChange={(e) => setAssessmentPeriod(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>KKM / KKTP</Label>
            <Input type="number" min={50} max={100} value={kkm} onChange={(e) => setKkm(Number(e.target.value))} />
          </div>
          <div className="space-y-1">
            <Label>Gaya Bahasa Laporan</Label>
            <Select value={tone} onChange={(e) => setTone(e.target.value as typeof tone)}>
              <option value="hangat_konstruktif">Hangat & Konstruktif</option>
              <option value="formal_akademis">Formal Akademis</option>
            </Select>
          </div>
          <div className="space-y-1 sm:col-span-2 lg:col-span-3">
            <Label>Fokus Kompetensi Periode Ini</Label>
            <Input
              value={competencyFocus}
              onChange={(e) => setCompetencyFocus(e.target.value)}
              placeholder="Contoh: Analisis teks eksposisi, presentasi argumentatif, dan penulisan esai"
            />
          </div>
        </CardContent>
      </Card>

      {/* Batch Student Rows */}
      <div className="space-y-4">
        {students.map((row, idx) => (
          <Card key={row.localId}>
            <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant="secondary">Siswa #{idx + 1}</Badge>
                <Badge variant="outline">Pseudonim AI: {row.pseudonym}</Badge>
                {row.status === 'done' && (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Siap Ditinjau
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {row.generatedDocumentId && (
                  <Button asChild size="sm" variant="outline">
                    <Link to={`/documents/${row.generatedDocumentId}`}>
                      Tinjau, Edit & Ekspor <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                )}
                <Button
                  size="sm"
                  onClick={() => generateRowReport(row)}
                  disabled={row.status === 'generating' || !privacyConsent}
                >
                  {row.status === 'generating' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Generate
                </Button>
                {students.length > 1 && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => removeRow(row.localId)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label className="text-xs">Nama Siswa (Disimpan Lokal / Opsional)</Label>
                <Input
                  value={row.realName}
                  onChange={(e) => updateRow(row.localId, { realName: e.target.value })}
                  placeholder="Nama asli (tidak dikirim ke AI)"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Kode Pseudonim</Label>
                <Input
                  value={row.pseudonym}
                  onChange={(e) => updateRow(row.localId, { pseudonym: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Hasil Belajar / Nilai (0–100)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={row.finalScore}
                  onChange={(e) => updateRow(row.localId, { finalScore: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1 sm:col-span-3">
                <Label className="text-xs">Kekuatan Siswa / Kompetensi yang Dikuasai *</Label>
                <Textarea
                  rows={2}
                  value={row.masteredCompetencies}
                  onChange={(e) => updateRow(row.localId, { masteredCompetencies: e.target.value })}
                  placeholder="Contoh: Sangat teliti dalam menganalisis argumen dan aktif memimpin diskusi kelompok"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs">Area yang Perlu Ditingkatkan</Label>
                <Input
                  value={row.developingCompetencies}
                  onChange={(e) => updateRow(row.localId, { developingCompetencies: e.target.value })}
                  placeholder="Contoh: Perlu meningkatkan manajemen waktu saat menyelesaikan tugas tertulis"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Catatan Guru</Label>
                <Input
                  value={row.teacherNotes}
                  onChange={(e) => updateRow(row.localId, { teacherNotes: e.target.value })}
                  placeholder="Sikap, kehadiran, motivasi..."
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
