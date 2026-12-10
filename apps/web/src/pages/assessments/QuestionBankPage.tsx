import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  CheckCircle2,
  Database,
  Edit3,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Shuffle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  BLOOM_LEVELS,
  QUESTION_TYPE_LABELS_ID,
  QUESTION_TYPES,
  type QuestionBankItem,
  type QuestionType,
} from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { questionBankService } from '@/services/questionBankService';
import {
  ConfirmDialog,
  EmptyState,
  FilterBar,
  MetricCard,
  PageContainer,
  PageHeader,
} from '@/components/common/CommonUI';
import { Button, IconButton } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormField, Input, Label, SearchInput, Select, Textarea } from '@/components/ui/input';
import { Badge, Skeleton } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const EMPTY_FORM = {
  subject: '',
  educationLevel: 'sma',
  gradeLevel: 'Kelas 10',
  topic: '',
  category: 'Evaluasi',
  questionType: 'pilihan_ganda',
  difficulty: 'sedang' as 'mudah' | 'sedang' | 'sulit',
  bloomLevel: 'C4' as 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6',
  competency: '',
  indicator: '',
  stimulus: '',
  questionText: '',
  optionsText: 'A. \nB. \nC. \nD. ',
  answerKey: '',
  explanation: '',
  score: 10,
  tagsText: '',
  isVerifiedByTeacher: false,
};

export function QuestionBankPage() {
  const uid = useAuthStore((s) => s.firebaseUser?.uid);
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [diffFilter, setDiffFilter] = useState('all');
  const [verifiedFilter, setVerifiedFilter] = useState<'all' | 'verified' | 'unverified'>('all');
  const [shuffledIds, setShuffledIds] = useState<string[] | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [deleteTarget, setDeleteTarget] = useState<QuestionBankItem | null>(null);
  const [answerKeyOpen, setAnswerKeyOpen] = useState(false);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);

  const { data: questions = [], isLoading } = useQuery({
    queryKey: ['questionBankItems', uid],
    queryFn: () => questionBankService.listQuestions(uid!),
    enabled: Boolean(uid),
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const options = form.optionsText.split('\n').map((s) => s.trim()).filter(Boolean);
      const tags = form.tagsText.split(',').map((s) => s.trim()).filter(Boolean);
      const payload = {
        subject: form.subject.trim() || 'Umum',
        educationLevel: form.educationLevel,
        gradeLevel: form.gradeLevel.trim() || 'Kelas 10',
        topic: form.topic.trim() || 'Umum',
        category: form.category.trim() || 'Evaluasi',
        questionType: form.questionType,
        difficulty: form.difficulty,
        bloomLevel: form.bloomLevel,
        competency: form.competency.trim(),
        indicator: form.indicator.trim(),
        stimulus: form.stimulus.trim(),
        questionText: form.questionText.trim(),
        options,
        answerKey: form.answerKey.trim(),
        explanation: form.explanation.trim(),
        score: Number(form.score) || 10,
        tags,
        isVerifiedByTeacher: form.isVerifiedByTeacher,
      };
      if (editingId) await questionBankService.updateQuestion(editingId, payload);
      else await questionBankService.createQuestion(uid!, payload);
    },
    onSuccess: () => {
      toast.success(editingId ? 'Butir soal diperbarui.' : 'Butir soal ditambahkan ke Bank Soal.');
      setEditorOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      queryClient.invalidateQueries({ queryKey: ['questionBankItems', uid] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => questionBankService.deleteQuestion(id),
    onSuccess: () => {
      toast.success('Butir soal dihapus.');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['questionBankItems', uid] });
    },
  });

  const toggleVerify = async (item: QuestionBankItem) => {
    await questionBankService.updateQuestion(item.id, { isVerifiedByTeacher: !item.isVerifiedByTeacher });
    toast.success(!item.isVerifiedByTeacher ? 'Soal ditandai terverifikasi oleh guru.' : 'Status verifikasi dicabut.');
    queryClient.invalidateQueries({ queryKey: ['questionBankItems', uid] });
  };

  const handleRegenerateSingle = async (item: QuestionBankItem) => {
    setRegeneratingId(item.id);
    try {
      const updated = await questionBankService.regenerateSingleQuestion({
        subject: item.subject,
        topic: item.topic,
        gradeLevel: item.gradeLevel,
        questionType: item.questionType,
        difficulty: item.difficulty,
        bloomLevel: item.bloomLevel,
        currentQuestion: item.questionText,
        customInstruction: 'Buat soal baru yang setara namun dengan konteks segar dan pembahasan jelas.',
      });
      await questionBankService.updateQuestion(item.id, { ...updated, isVerifiedByTeacher: false });
      toast.success('Butir soal di-regenerate oleh AI. Silakan periksa & verifikasi!');
      queryClient.invalidateQueries({ queryKey: ['questionBankItems', uid] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal meregenerasi butir soal.');
    } finally {
      setRegeneratingId(null);
    }
  };

  const openEdit = (item: QuestionBankItem) => {
    setEditingId(item.id);
    setForm({
      subject: item.subject,
      educationLevel: item.educationLevel,
      gradeLevel: item.gradeLevel,
      topic: item.topic,
      category: item.category,
      questionType: item.questionType,
      difficulty: item.difficulty,
      bloomLevel: item.bloomLevel,
      competency: item.competency,
      indicator: item.indicator,
      stimulus: item.stimulus || '',
      questionText: item.questionText,
      optionsText: (item.options || []).join('\n'),
      answerKey: item.answerKey,
      explanation: item.explanation,
      score: item.score,
      tagsText: (item.tags || []).join(', '),
      isVerifiedByTeacher: item.isVerifiedByTeacher,
    });
    setEditorOpen(true);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = questions.filter((item) => {
      if (typeFilter !== 'all' && item.questionType !== typeFilter) return false;
      if (diffFilter !== 'all' && item.difficulty !== diffFilter) return false;
      if (verifiedFilter === 'verified' && !item.isVerifiedByTeacher) return false;
      if (verifiedFilter === 'unverified' && item.isVerifiedByTeacher) return false;
      if (!q) return true;
      return (
        item.questionText.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
    if (!shuffledIds) return base;
    const rank = new Map(shuffledIds.map((id, idx) => [id, idx]));
    return [...base].sort((a, b) => (rank.get(a.id) ?? 9999) - (rank.get(b.id) ?? 9999));
  }, [questions, search, typeFilter, diffFilter, verifiedFilter, shuffledIds]);

  const handleRandomize = () => {
    const ids = filtered.map((q) => q.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = ids[i]!;
      ids[i] = ids[j]!;
      ids[j] = tmp;
    }
    setShuffledIds(ids);
    toast.success('Urutan soal berhasil diacak!');
  };

  const verifiedCount = questions.filter((q) => q.isVerifiedByTeacher).length;
  const totalPoints = filtered.reduce((acc, q) => acc + q.score, 0);

  return (
    <PageContainer>
      <PageHeader
        title="Bank Soal Interaktif"
        description="Kelola butir soal secara individual: CRUD Firestore, verifikasi guru, acak urutan, regenerasi AI per soal, dan kunci jawaban."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handleRandomize} disabled={filtered.length < 2}>
              <Shuffle className="h-3.5 w-3.5" />
              Acak Soal
            </Button>
            <Button variant="outline" size="sm" onClick={() => setAnswerKeyOpen(true)} disabled={filtered.length === 0}>
              <KeyRound className="h-3.5 w-3.5" />
              Kunci Jawaban
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
                setEditorOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Soal
            </Button>
            <Button asChild size="sm" variant="ai">
              <Link to="/generators/assessment">
                <Sparkles className="h-3.5 w-3.5" />
                Generate Paket AI
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Total Butir Soal" value={questions.length} hint="Tersimpan di Bank Soal Anda" icon={<Database className="h-4 w-4" />} />
        <MetricCard
          label="Terverifikasi Guru"
          value={verifiedCount}
          hint={`${questions.length - verifiedCount} perlu pemeriksaan`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          accentClass="bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
        />
        <MetricCard
          label="Total Skor Tampil"
          value={`${totalPoints} poin`}
          hint={`Dari ${filtered.length} soal terpilih`}
          icon={<KeyRound className="h-4 w-4" />}
          accentClass="bg-amber-500/12 text-amber-600 dark:text-amber-400"
        />
      </div>

      <FilterBar className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 space-y-0">
        <SearchInput value={search} onChange={setSearch} placeholder="Cari soal, topik, atau tag..." />
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="all">Semua 10 Jenis Soal</option>
          {QUESTION_TYPES.map((t) => (
            <option key={t} value={t}>{QUESTION_TYPE_LABELS_ID[t]}</option>
          ))}
        </Select>
        <Select value={diffFilter} onChange={(e) => setDiffFilter(e.target.value)}>
          <option value="all">Semua Kesulitan</option>
          <option value="mudah">Mudah</option>
          <option value="sedang">Sedang</option>
          <option value="sulit">Sulit</option>
        </Select>
        <Select value={verifiedFilter} onChange={(e) => setVerifiedFilter(e.target.value as typeof verifiedFilter)}>
          <option value="all">Semua Verifikasi</option>
          <option value="verified">Terverifikasi Guru</option>
          <option value="unverified">Perlu Diperiksa</option>
        </Select>
      </FilterBar>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Database className="h-6 w-6" />}
          title="Bank Soal masih kosong"
          description="Tambahkan butir soal secara manual atau buat paket asesmen baru menggunakan AI Assessment Generator."
          action={
            <>
              <Button onClick={() => setEditorOpen(true)}>Tambah Soal Manual</Button>
              <Button asChild variant="ai"><Link to="/generators/question-bank">Generate dengan AI</Link></Button>
            </>
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((item, idx) => (
            <Card key={item.id}>
              <CardHeader className="pb-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="default" className="font-mono">#{idx + 1}</Badge>
                    <Badge variant="secondary">
                      {QUESTION_TYPE_LABELS_ID[item.questionType as QuestionType] || item.questionType}
                    </Badge>
                    <Badge variant="outline" className="font-mono">{item.bloomLevel}</Badge>
                    <Badge variant="outline" className="capitalize">{item.difficulty}</Badge>
                    <Badge variant="outline">{item.score} poin</Badge>
                    <Badge variant={item.isVerifiedByTeacher ? 'success' : 'warning'}>
                      {item.isVerifiedByTeacher ? 'Terverifikasi Guru' : 'Perlu Pemeriksaan'}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-0.5">
                    <IconButton label="Verifikasi kunci & pembahasan" className="h-8 w-8" onClick={() => toggleVerify(item)}>
                      <CheckCircle2 className={`h-4 w-4 ${item.isVerifiedByTeacher ? 'text-emerald-600' : 'text-muted-foreground'}`} />
                    </IconButton>
                    <IconButton
                      label="Regenerate butir soal dengan AI"
                      className="h-8 w-8"
                      onClick={() => handleRegenerateSingle(item)}
                      disabled={regeneratingId === item.id}
                    >
                      {regeneratingId === item.id ? (
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      ) : (
                        <RefreshCw className="h-4 w-4 text-primary" />
                      )}
                    </IconButton>
                    <IconButton label="Edit soal" className="h-8 w-8" onClick={() => openEdit(item)}>
                      <Edit3 className="h-4 w-4" />
                    </IconButton>
                    <IconButton label="Hapus soal" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteTarget(item)}>
                      <Trash2 className="h-4 w-4" />
                    </IconButton>
                  </div>
                </div>
                <CardTitle className="text-xs text-muted-foreground font-normal pt-1">
                  {item.subject} • {item.gradeLevel} • Topik: {item.topic}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-sm">
                {item.stimulus && (
                  <div className="rounded-xl bg-surface p-3 text-xs border-l-3 border-primary">
                    <strong>Stimulus:</strong> {item.stimulus}
                  </div>
                )}
                <p className="font-medium text-foreground whitespace-pre-wrap leading-relaxed">{item.questionText}</p>
                {item.options && item.options.length > 0 && (
                  <ul className="pl-4 space-y-1 text-xs text-muted-foreground">
                    {item.options.map((opt, i) => (
                      <li key={i}>{opt}</li>
                    ))}
                  </ul>
                )}
                <div className="rounded-xl bg-emerald-500/8 border border-emerald-500/20 p-3 text-xs space-y-1">
                  <p><strong className="text-emerald-700 dark:text-emerald-400">Kunci Jawaban:</strong> {item.answerKey}</p>
                  <p className="text-muted-foreground"><strong>Pembahasan:</strong> {item.explanation}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Question Dialog */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Butir Soal' : 'Tambah Butir Soal Baru'}</DialogTitle>
            <DialogDescription>Simpan butir soal terstruktur ke Bank Soal Firestore Anda.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField>
              <Label>Mata Pelajaran</Label>
              <Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Matematika" />
            </FormField>
            <FormField>
              <Label>Topik</Label>
              <Input value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="Fungsi Kuadrat" />
            </FormField>
            <FormField>
              <Label>Jenis Soal</Label>
              <Select value={form.questionType} onChange={(e) => setForm({ ...form, questionType: e.target.value })}>
                {QUESTION_TYPES.map((t) => (
                  <option key={t} value={t}>{QUESTION_TYPE_LABELS_ID[t]}</option>
                ))}
              </Select>
            </FormField>
            <div className="grid grid-cols-3 gap-2">
              <FormField>
                <Label>Kesulitan</Label>
                <Select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as typeof form.difficulty })}>
                  <option value="mudah">Mudah</option>
                  <option value="sedang">Sedang</option>
                  <option value="sulit">Sulit</option>
                </Select>
              </FormField>
              <FormField>
                <Label>Bloom</Label>
                <Select value={form.bloomLevel} onChange={(e) => setForm({ ...form, bloomLevel: e.target.value as typeof form.bloomLevel })}>
                  {BLOOM_LEVELS.map((b) => <option key={b} value={b}>{b}</option>)}
                </Select>
              </FormField>
              <FormField>
                <Label>Skor</Label>
                <Input type="number" min={1} max={100} value={form.score} onChange={(e) => setForm({ ...form, score: Number(e.target.value) })} />
              </FormField>
            </div>
            <FormField className="sm:col-span-2">
              <Label>Stimulus / Bacaan / Data (Opsional)</Label>
              <Textarea rows={2} value={form.stimulus} onChange={(e) => setForm({ ...form, stimulus: e.target.value })} />
            </FormField>
            <FormField className="sm:col-span-2">
              <Label>Pertanyaan *</Label>
              <Textarea rows={3} value={form.questionText} onChange={(e) => setForm({ ...form, questionText: e.target.value })} />
            </FormField>
            <FormField className="sm:col-span-2">
              <Label>Pilihan Jawaban (1 baris per opsi, kosongkan jika esai)</Label>
              <Textarea rows={3} value={form.optionsText} onChange={(e) => setForm({ ...form, optionsText: e.target.value })} />
            </FormField>
            <FormField>
              <Label>Kunci Jawaban *</Label>
              <Input value={form.answerKey} onChange={(e) => setForm({ ...form, answerKey: e.target.value })} />
            </FormField>
            <FormField>
              <Label>Tag (pisahkan dengan koma)</Label>
              <Input value={form.tagsText} onChange={(e) => setForm({ ...form, tagsText: e.target.value })} placeholder="PTS, HOTS, Aljabar" />
            </FormField>
            <FormField className="sm:col-span-2">
              <Label>Pembahasan *</Label>
              <Textarea rows={2} value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} />
            </FormField>
            <label className="flex items-center gap-2 text-xs sm:col-span-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isVerifiedByTeacher}
                onChange={(e) => setForm({ ...form, isVerifiedByTeacher: e.target.checked })}
                className="accent-primary"
              />
              Saya telah memeriksa dan memvalidasi kunci jawaban serta pembahasan soal ini.
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditorOpen(false)}>Batal</Button>
            <Button
              variant="ai"
              disabled={!form.questionText.trim() || !form.answerKey.trim()}
              loading={saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              Simpan Butir Soal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Answer Key Modal */}
      <Dialog open={answerKeyOpen} onOpenChange={setAnswerKeyOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Kunci Jawaban & Pedoman Skor ({filtered.length} Soal)</DialogTitle>
            <DialogDescription>Total Skor Maksimal: {totalPoints} poin</DialogDescription>
          </DialogHeader>
          <div className="max-h-96 overflow-y-auto divide-y divide-border text-sm">
            {filtered.map((q, idx) => (
              <div key={q.id} className="py-2.5 flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    No. {idx + 1} — <span className="text-emerald-600 dark:text-emerald-400">{q.answerKey}</span>
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">{q.explanation}</p>
                </div>
                <Badge variant="outline" className="shrink-0">{q.score} poin</Badge>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Butir Soal?"
        description="Butir soal ini akan dihapus permanen dari Bank Soal Firestore Anda."
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </PageContainer>
  );
}
