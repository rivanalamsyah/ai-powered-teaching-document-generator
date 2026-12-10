import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, FileSearch, Loader2, Sparkles } from 'lucide-react';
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
import { PageHeader } from '@/components/common/CommonUI';
import { ModuleIcon } from '@/components/common/ModuleIcon';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getDefaultModuleFields, ModuleSpecificFields } from '@/components/generators/ModuleSpecificFields';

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
    topic: '',
    timeAllocation: '2 x 45 menit',
    language: 'id' as SupportedLanguage,
    additionalNotes: '',
    referenceIds: [] as string[],
  });

  const [moduleFields, setModuleFields] = useState<Record<string, unknown>>(() =>
    getDefaultModuleFields(typedModuleId),
  );
  const [generating, setGenerating] = useState(false);

  // Reset module-specific fields when moduleId changes or templateId is provided
  useEffect(() => {
    const base = getDefaultModuleFields(typedModuleId);
    const tplId = searchParams.get('templateId');
    const preRefId = searchParams.get('referenceId');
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
      toast.error(err instanceof Error ? err.message : 'Gagal menghasilkan dokumen. Pastikan Firebase Functions & GEMINI_API_KEY aktif.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-4">
        <Link to="/generators" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Semua Generator
        </Link>
      </div>

      <PageHeader
        title={modDef.name}
        description={modDef.description}
        actions={
          <div className="flex items-center gap-1.5">
            {modDef.supportedExports.map((fmt) => (
              <Badge key={fmt} variant="secondary" className="uppercase">
                {fmt}
              </Badge>
            ))}
          </div>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Identitas Pendidikan */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ModuleIcon name={modDef.icon} className="h-4 w-4 text-primary" />
              1. Identitas & Konteks Pembelajaran
            </CardTitle>
            <CardDescription>Informasi ini akan muncul pada kop/cover dokumen dan memandu konteks AI.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Satuan Pendidikan *</Label>
              <Input value={identity.institutionName} onChange={(e) => setIdentity({ ...identity, institutionName: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label>Nama Pendidik *</Label>
              <Input value={identity.authorName} onChange={(e) => setIdentity({ ...identity, authorName: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label>Jenjang Pendidikan *</Label>
              <Select value={identity.educationLevel} onChange={(e) => setIdentity({ ...identity, educationLevel: e.target.value as EducationLevelCode })}>
                <option value="sd">SD / MI</option>
                <option value="smp">SMP / MTs</option>
                <option value="sma">SMA / MA</option>
                <option value="smk">SMK / MAK</option>
                <option value="pt">Perguruan Tinggi</option>
                <option value="kursus">Lembaga Kursus / Pelatihan</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Kurikulum *</Label>
              <Select value={identity.curriculum} onChange={(e) => setIdentity({ ...identity, curriculum: e.target.value as CurriculumCode })}>
                <option value="kurikulum_merdeka">Kurikulum Merdeka</option>
                <option value="kurikulum_2013">Kurikulum 2013 (K13)</option>
                <option value="obe_pt">OBE Perguruan Tinggi</option>
                <option value="cambridge">Cambridge / Internasional</option>
                <option value="custom">Kustom</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Mata Pelajaran / Mata Kuliah *</Label>
              <Input placeholder="Contoh: Matematika / Informatika / Biologi" value={identity.subject} onChange={(e) => setIdentity({ ...identity, subject: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label>Kelas / Fase / Semester *</Label>
              <Input placeholder="Contoh: Kelas 10 (Fase E) / Semester 3" value={identity.gradeLevel} onChange={(e) => setIdentity({ ...identity, gradeLevel: e.target.value })} required />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Topik / Materi Pembelajaran *</Label>
              <Input placeholder="Contoh: Sistem Persamaan Linear Tiga Variabel dan Penerapannya" value={identity.topic} onChange={(e) => setIdentity({ ...identity, topic: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label>Tahun Ajaran</Label>
              <Input value={identity.academicYear} onChange={(e) => setIdentity({ ...identity, academicYear: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Semester</Label>
              <Select
                value={identity.semester}
                onChange={(e) => setIdentity({ ...identity, semester: e.target.value as 'Ganjil' | 'Genap' | 'Tahunan' })}
              >
                <option value="Ganjil">Semester Ganjil</option>
                <option value="Genap">Semester Genap</option>
                <option value="Tahunan">Tahunan (Ganjil & Genap)</option>
              </Select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Alokasi Waktu / Durasi</Label>
              <Input placeholder="2 x 45 menit" value={identity.timeAllocation} onChange={(e) => setIdentity({ ...identity, timeAllocation: e.target.value })} />
            </div>
          </CardContent>
        </Card>

        {/* Section 2: Parameter Spesifik Modul */}
        <Card>
          <CardHeader>
            <CardTitle>2. Parameter Khusus {modDef.shortName}</CardTitle>
            <CardDescription>Konfigurasi pedagogis spesifik yang menentukan struktur hasil dokumen.</CardDescription>
          </CardHeader>
          <CardContent>
            <ModuleSpecificFields
              moduleId={typedModuleId}
              values={moduleFields}
              onChange={(key, value) => setModuleFields((prev) => ({ ...prev, [key]: value }))}
            />
          </CardContent>
        </Card>

        {/* Section 3: Referensi & Catatan Tambahan */}
        <Card>
          <CardHeader>
            <CardTitle>3. Konteks Referensi & Instruksi Tambahan (Opsional)</CardTitle>
            <CardDescription>Pilih dokumen referensi PDF/DOCX yang telah diunggah agar AI mengacu pada materi Anda.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {readyReferences.length > 0 ? (
              <div className="space-y-2">
                <Label>Gunakan Dokumen Referensi (maks 5)</Label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {readyReferences.map((refItem) => (
                    <label key={refItem.id} className="flex items-start gap-2.5 rounded-lg border border-border p-2.5 text-xs cursor-pointer hover:bg-muted/40">
                      <input
                        type="checkbox"
                        checked={identity.referenceIds.includes(refItem.id)}
                        onChange={() => toggleReference(refItem.id)}
                        className="mt-0.5"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-foreground truncate">{refItem.fileName}</p>
                        <p className="text-muted-foreground line-clamp-1">{refItem.summary}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-2">
                  <FileSearch className="h-4 w-4" />
                  Belum ada dokumen referensi yang diunggah.
                </span>
                <Link to="/references" className="text-primary font-medium hover:underline">
                  Unggah Referensi
                </Link>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Catatan / Instruksi Tambahan untuk AI</Label>
              <Textarea
                placeholder="Contoh: Fokuskan contoh soal pada konteks pertanian lokal / sertakan adaptasi untuk kelas inklusi..."
                value={identity.additionalNotes}
                onChange={(e) => setIdentity({ ...identity, additionalNotes: e.target.value })}
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="outline" asChild disabled={generating}>
            <Link to="/generators">Batal</Link>
          </Button>
          <Button type="submit" size="lg" disabled={generating}>
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sedang Menyusun Dokumen dengan Gemini AI...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate {modDef.shortName} Sekarang
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
