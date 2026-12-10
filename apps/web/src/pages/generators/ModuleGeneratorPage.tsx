import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileSearch,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  GENERATOR_MODULE_IDS,
  MODULE_INPUT_SCHEMAS,
  MODULE_MAP,
  type CurriculumCode,
  type EducationLevelCode,
  type GeneratorModuleId,
  type SupportedLanguage,
} from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { catalogService } from '@/services/catalogService';
import { documentService } from '@/services/documentService';
import {
  FileTypeIcon,
  PageContainer,
  PageHeader,
  ProgressIndicator,
  Stepper,
} from '@/components/common/CommonUI';
import { ModuleIcon } from '@/components/common/ModuleIcon';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormField, Input, Label, Select, Textarea } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getDefaultModuleFields, ModuleSpecificFields } from '@/components/generators/ModuleSpecificFields';

const STEPS = [
  { id: 'identity', label: 'Identitas & Konteks', description: 'Jenjang, kurikulum, topik' },
  { id: 'pedagogy', label: 'Parameter Pedagogis', description: 'Struktur khusus modul' },
  { id: 'context', label: 'Referensi & Output', description: 'Dokumen acuan & catatan' },
];

export function ModuleGeneratorPage() {
  const { moduleId } = useParams<{ moduleId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { firebaseUser, userRecord, userProfile } = useAuthStore();

  const isValidModule = GENERATOR_MODULE_IDS.includes(moduleId as GeneratorModuleId);
  const typedModuleId = (isValidModule ? moduleId : 'modul-ajar') as GeneratorModuleId;
  const modDef = MODULE_MAP[typedModuleId];
  const uid = firebaseUser?.uid;

  const [step, setStep] = useState(0);
  const [showAllSections, setShowAllSections] = useState(false);

  const { data: references = [] } = useQuery({
    queryKey: ['references', uid],
    queryFn: () => catalogService.listReferences(uid!),
    enabled: Boolean(uid),
  });

  const { data: templates = [] } = useQuery({
    queryKey: ['templates', uid],
    queryFn: () => catalogService.listTemplates(uid!),
    enabled: Boolean(uid),
  });

  const [identity, setIdentity] = useState({
    institutionName: userProfile?.institutionName || 'SMA Negeri 1 Indonesia',
    authorName: userRecord?.displayName || firebaseUser?.displayName || '',
    authorIdNumber: userProfile?.nipNuptk || '',
    educationLevel: (userProfile?.educationLevelCode || 'sma') as EducationLevelCode,
    subject: '',
    gradeLevel: 'Kelas 10',
    curriculum: (userProfile?.curriculumPreference || 'kurikulum_merdeka') as CurriculumCode,
    academicYear: '2026/2027',
    semester: 'Ganjil' as 'Ganjil' | 'Genap' | 'Tahunan',
    topic: searchParams.get('topic') || '',
    timeAllocation: '2 x 45 menit',
    language: 'id' as SupportedLanguage,
    additionalNotes: '',
    referenceIds: [] as string[],
  });

  const [moduleFields, setModuleFields] = useState<Record<string, unknown>>(() =>
    getDefaultModuleFields(typedModuleId),
  );
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    const base = getDefaultModuleFields(typedModuleId);
    const tplId = searchParams.get('templateId');
    const preRefId = searchParams.get('referenceId');
    const preTopic = searchParams.get('topic');

    if (preTopic) {
      setIdentity((prev) => ({ ...prev, topic: preTopic }));
    }
    if (tplId) {
      const tpl = templates.find((t) => t.id === tplId);
      if (tpl?.defaultValues) {
        setModuleFields({ ...base, ...tpl.defaultValues });
        if (typeof tpl.defaultValues.curriculum === 'string') {
          setIdentity((prev) => ({ ...prev, curriculum: tpl.defaultValues.curriculum as CurriculumCode }));
        }
        return;
      }
    }
    if (preRefId) {
      setIdentity((prev) => ({ ...prev, referenceIds: [preRefId] }));
    }
    setModuleFields(base);
    setStep(0);
  }, [typedModuleId, searchParams, templates]);

  if (!isValidModule) {
    return (
      <div className="text-center py-16 space-y-3">
        <p className="text-lg font-semibold">Modul generator tidak ditemukan.</p>
        <Button asChild>
          <Link to="/generators">Kembali ke Daftar Generator</Link>
        </Button>
      </div>
    );
  }

  const readyReferences = references.filter((r) => r.status === 'ready');

  const toggleReference = (refId: string) => {
    setIdentity((prev) => ({
      ...prev,
      referenceIds: prev.referenceIds.includes(refId)
        ? prev.referenceIds.filter((x) => x !== refId)
        : [...prev.referenceIds, refId].slice(0, 5),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const combinedPayload = { ...identity, ...moduleFields };
    const schema = MODULE_INPUT_SCHEMAS[typedModuleId];
    const parsed = schema.safeParse(combinedPayload);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      toast.error(firstIssue ? `${firstIssue.path.join('.')}: ${firstIssue.message}` : 'Mohon lengkapi semua kolom wajib.');
      return;
    }

    setGenerating(true);
    try {
      const result = await documentService.generateDocument({
        moduleType: typedModuleId,
        payload: parsed.data as Record<string, unknown>,
      });
      toast.success(`"${result.title}" berhasil dibuat oleh Gemini AI!`);
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['usageStatistics'] });
      queryClient.invalidateQueries({ queryKey: ['generationHistory'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      navigate(`/documents/${result.documentId}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menghasilkan dokumen. Pastikan backend API & GEMINI_API_KEY aktif.');
    } finally {
      setGenerating(false);
    }
  };

  const completionPct = Math.min(
    100,
    [
      Boolean(identity.institutionName.trim()),
      Boolean(identity.authorName.trim()),
      Boolean(identity.subject.trim()),
      Boolean(identity.topic.trim()),
    ].filter(Boolean).length * 25,
  );

  return (
    <PageContainer>
      <PageHeader
        title={modDef.name}
        description={modDef.description}
        breadcrumbs={[
          { label: 'Generator AI', to: '/generators' },
          { label: modDef.shortName },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowAllSections((v) => !v)}
            >
              {showAllSections ? 'Mode Bertahap (Wizard)' : 'Tampilkan Semua Bagian'}
            </Button>
            <Button type="button" variant="ghost" size="sm" asChild>
              <Link to="/generators">
                <ArrowLeft className="h-3.5 w-3.5" />
                Semua Modul
              </Link>
            </Button>
          </div>
        }
      />

      {!showAllSections && (
        <Stepper steps={STEPS} currentStep={step} onStepClick={setStep} />
      )}

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left 8 Columns: Structured Form */}
        <div className="lg:col-span-8 space-y-6">
          {/* Section 1: Identitas Pendidikan */}
          {(showAllSections || step === 0) && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-secondary text-primary">
                    <ModuleIcon name={modDef.icon} className="h-4 w-4" />
                  </span>
                  1. Identitas & Konteks Pembelajaran
                </CardTitle>
                <CardDescription>
                  Informasi ini menjadi kop/cover dokumen dan konteks utama Gemini AI.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <FormField>
                  <Label>Satuan Pendidikan *</Label>
                  <Input
                    value={identity.institutionName}
                    onChange={(e) => setIdentity({ ...identity, institutionName: e.target.value })}
                    required
                  />
                </FormField>
                <FormField>
                  <Label>Nama Pendidik *</Label>
                  <Input
                    value={identity.authorName}
                    onChange={(e) => setIdentity({ ...identity, authorName: e.target.value })}
                    required
                  />
                </FormField>
                <FormField>
                  <Label>Jenjang Pendidikan *</Label>
                  <Select
                    value={identity.educationLevel}
                    onChange={(e) => setIdentity({ ...identity, educationLevel: e.target.value as EducationLevelCode })}
                  >
                    <option value="sd">SD / MI</option>
                    <option value="smp">SMP / MTs</option>
                    <option value="sma">SMA / MA</option>
                    <option value="smk">SMK / MAK</option>
                    <option value="pt">Perguruan Tinggi</option>
                    <option value="kursus">Lembaga Kursus / Pelatihan</option>
                  </Select>
                </FormField>
                <FormField>
                  <Label>Kurikulum *</Label>
                  <Select
                    value={identity.curriculum}
                    onChange={(e) => setIdentity({ ...identity, curriculum: e.target.value as CurriculumCode })}
                  >
                    <option value="kurikulum_merdeka">Kurikulum Merdeka</option>
                    <option value="kurikulum_2013">Kurikulum 2013 (K13)</option>
                    <option value="obe_pt">OBE Perguruan Tinggi</option>
                    <option value="cambridge">Cambridge / Internasional</option>
                    <option value="custom">Kustom</option>
                  </Select>
                </FormField>
                <FormField>
                  <Label>Mata Pelajaran / Mata Kuliah *</Label>
                  <Input
                    placeholder="Contoh: Matematika / Informatika / Biologi"
                    value={identity.subject}
                    onChange={(e) => setIdentity({ ...identity, subject: e.target.value })}
                    required
                  />
                </FormField>
                <FormField>
                  <Label>Kelas / Fase / Semester *</Label>
                  <Input
                    placeholder="Contoh: Kelas 10 (Fase E)"
                    value={identity.gradeLevel}
                    onChange={(e) => setIdentity({ ...identity, gradeLevel: e.target.value })}
                    required
                  />
                </FormField>
                <FormField className="sm:col-span-2">
                  <Label>Topik / Materi Pembelajaran *</Label>
                  <Input
                    placeholder="Contoh: Sistem Persamaan Linear Tiga Variabel dan Penerapannya"
                    value={identity.topic}
                    onChange={(e) => setIdentity({ ...identity, topic: e.target.value })}
                    required
                  />
                </FormField>
                <FormField>
                  <Label>Tahun Ajaran</Label>
                  <Input
                    value={identity.academicYear}
                    onChange={(e) => setIdentity({ ...identity, academicYear: e.target.value })}
                  />
                </FormField>
                <FormField>
                  <Label>Semester</Label>
                  <Select
                    value={identity.semester}
                    onChange={(e) => setIdentity({ ...identity, semester: e.target.value as 'Ganjil' | 'Genap' | 'Tahunan' })}
                  >
                    <option value="Ganjil">Semester Ganjil</option>
                    <option value="Genap">Semester Genap</option>
                    <option value="Tahunan">Tahunan (Ganjil & Genap)</option>
                  </Select>
                </FormField>
                <FormField className="sm:col-span-2">
                  <Label>Alokasi Waktu / Durasi</Label>
                  <Input
                    placeholder="2 x 45 menit"
                    value={identity.timeAllocation}
                    onChange={(e) => setIdentity({ ...identity, timeAllocation: e.target.value })}
                  />
                </FormField>
              </CardContent>
            </Card>
          )}

          {/* Section 2: Parameter Spesifik Modul */}
          {(showAllSections || step === 1) && (
            <Card>
              <CardHeader>
                <CardTitle>2. Parameter Khusus {modDef.shortName}</CardTitle>
                <CardDescription>
                  Konfigurasi pedagogis spesifik yang menentukan struktur hasil dokumen.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ModuleSpecificFields
                  moduleId={typedModuleId}
                  values={moduleFields}
                  onChange={(key, value) => setModuleFields((prev) => ({ ...prev, [key]: value }))}
                />
              </CardContent>
            </Card>
          )}

          {/* Section 3: Referensi & Catatan Tambahan */}
          {(showAllSections || step === 2) && (
            <Card>
              <CardHeader>
                <CardTitle>3. Konteks Referensi & Instruksi Tambahan</CardTitle>
                <CardDescription>
                  Lampirkan dokumen referensi PDF/DOCX milik Anda agar AI menyusun materi berbasis konteks aktual.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {readyReferences.length > 0 ? (
                  <div className="space-y-2">
                    <Label>Pilih Dokumen Referensi (maks. 5)</Label>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {readyReferences.map((refItem) => (
                        <label
                          key={refItem.id}
                          className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs cursor-pointer transition-colors ${
                            identity.referenceIds.includes(refItem.id)
                              ? 'border-primary bg-secondary/40'
                              : 'border-border hover:bg-muted/40'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={identity.referenceIds.includes(refItem.id)}
                            onChange={() => toggleReference(refItem.id)}
                            className="mt-0.5 accent-primary"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground truncate">{refItem.fileName}</p>
                            <p className="text-muted-foreground line-clamp-1 mt-0.5">{refItem.summary}</p>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <FileSearch className="h-4 w-4 text-primary shrink-0" />
                      Belum ada dokumen referensi yang diunggah.
                    </span>
                    <Link to="/references" className="text-primary font-semibold hover:underline shrink-0">
                      Unggah Referensi
                    </Link>
                  </div>
                )}

                <FormField>
                  <Label>Catatan / Instruksi Tambahan untuk AI (Opsional)</Label>
                  <Textarea
                    placeholder="Contoh: Fokuskan studi kasus pada konteks lokal, sertakan diferensiasi siswa..."
                    value={identity.additionalNotes}
                    onChange={(e) => setIdentity({ ...identity, additionalNotes: e.target.value })}
                  />
                </FormField>
              </CardContent>
            </Card>
          )}

          {/* Wizard Navigation Footer */}
          {!showAllSections && (
            <div className="flex items-center justify-between gap-3 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={step === 0 || generating}
              >
                <ArrowLeft className="h-4 w-4" />
                Sebelumnya
              </Button>
              {step < STEPS.length - 1 ? (
                <Button type="button" onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}>
                  Langkah Berikutnya
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="submit" variant="ai" size="lg" loading={generating}>
                  {!generating && <Sparkles className="h-4 w-4" />}
                  {generating ? 'Menyusun dengan Gemini AI...' : `Generate ${modDef.shortName}`}
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Right 4 Columns: Live Specification Summary & Action Panel */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Ringkasan Spesifikasi</CardTitle>
              <CardDescription className="text-xs">
                Pratinjau parameter sebelum dikirim ke Gemini AI.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <ProgressIndicator value={completionPct} label="Kelengkapan Konteks Utama" />

              <dl className="space-y-2 border-t border-border pt-3">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Modul</dt>
                  <dd className="font-semibold text-foreground text-right">{modDef.shortName}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Jenjang</dt>
                  <dd className="font-semibold uppercase text-foreground">{identity.educationLevel}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Mata Pelajaran</dt>
                  <dd className="font-semibold text-foreground text-right truncate max-w-[160px]">
                    {identity.subject || 'Belum diisi'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Topik</dt>
                  <dd className="font-semibold text-foreground text-right truncate max-w-[160px]">
                    {identity.topic || 'Belum diisi'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Referensi</dt>
                  <dd className="font-semibold text-foreground">{identity.referenceIds.length} file</dd>
                </div>
              </dl>

              <div className="space-y-1.5 border-t border-border pt-3">
                <p className="text-[11px] font-medium text-muted-foreground">Format Ekspor Didukung</p>
                <div className="flex flex-wrap gap-1.5">
                  {modDef.supportedExports.map((fmt) => (
                    <Badge key={fmt} variant="outline" className="uppercase font-mono text-[10px]">
                      <FileTypeIcon format={fmt} className="h-3 w-3" />
                      {fmt}
                    </Badge>
                  ))}
                </div>
              </div>

              <Button type="submit" variant="ai" className="w-full" size="lg" disabled={generating}>
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sedang Menyusun Dokumen...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate {modDef.shortName}
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-surface/60">
            <CardContent className="p-4 space-y-2 text-xs text-muted-foreground">
              <p className="font-semibold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Standar Mutu EduDoc AI
              </p>
              <ul className="space-y-1.5">
                <li className="flex items-start gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Output JSON terstruktur divalidasi dengan schema Zod sebelum disimpan.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Dapat disunting bebas di Smart Editor & diekspor ulang tanpa panggil AI lagi.</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </aside>
      </form>
    </PageContainer>
  );
}
