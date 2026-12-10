import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  History,
  ListTree,
  Loader2,
  PenTool,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Table2,
} from 'lucide-react';
import {
  MODULE_MAP,
  normalizeModuleOutput,
  renderNormalizedModelToHtml,
  type DocumentStatus,
  type ExportFormat,
  type ExportMode,
  type RubricOutput,
} from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { documentService } from '@/services/documentService';
import { downloadBase64File } from '@/services/backendClient';
import { sanitizeDocumentHtml } from '@/lib/sanitize';
import { SmartDocumentEditor } from '@/components/editor/SmartDocumentEditor';
import { RubricInteractiveEditor } from '@/components/editor/RubricInteractiveEditor';
import { FileTypeIcon } from '@/components/common/CommonUI';
import { Button } from '@/components/ui/button';
import { FormField, Input, Label, Select, Textarea } from '@/components/ui/input';
import { Badge, Skeleton } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const ALL_EXPORTS: Array<{ format: ExportFormat; label: string; desc: string }> = [
  { format: 'docx', label: 'Microsoft Word (.docx)', desc: 'Cover, tabel terstruktur, header, footer & nomor halaman' },
  { format: 'pdf', label: 'PDF Siap Cetak (.pdf)', desc: 'Format A4 profesional siap cetak dan dibagikan' },
  { format: 'xlsx', label: 'Microsoft Excel (.xlsx)', desc: 'Multi-sheet terstruktur untuk tabel, kisi-kisi, rubrik & prota/promes' },
  { format: 'pptx', label: 'PowerPoint (.pptx)', desc: 'Slide presentasi 16:9 otomatis siap mengajar di kelas' },
  { format: 'html', label: 'Dokumen Web (.html)', desc: 'File HTML mandiri yang ringan untuk LMS / browser' },
];

function extractOutlineAndMetrics(html: string) {
  const headings: Array<{ level: number; text: string }> = [];
  const headingRegex = /<h([1-3])[^>]*>(.*?)<\/h\1>/gi;
  let match: RegExpExecArray | null;
  while ((match = headingRegex.exec(html)) !== null) {
    const clean = match[2]!.replace(/<[^>]+>/g, '').trim();
    if (clean) headings.push({ level: Number(match[1]), text: clean });
  }
  const plainText = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const words = plainText ? plainText.split(' ').length : 0;
  return { headings, words, chars: plainText.length };
}

export function DocumentEditorPage() {
  const { documentId } = useParams<{ documentId: string }>();
  const navigate = useNavigate();
  const { firebaseUser, userSettings } = useAuthStore();
  const uid = firebaseUser?.uid;
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [htmlContent, setHtmlContent] = useState('');
  const [headerText, setHeaderText] = useState('');
  const [footerText, setFooterText] = useState('');
  const [lastAutoSavedAt, setLastAutoSavedAt] = useState<string | null>(null);
  const [status, setStatus] = useState<DocumentStatus>('draft');
  const [viewMode, setViewMode] = useState<'edit' | 'preview' | 'rubric'>('edit');
  const [showOutline, setShowOutline] = useState(true);

  const [exportOpen, setExportOpen] = useState(false);
  const [exportMode, setExportMode] = useState<ExportMode>('default');
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [regenOpen, setRegenOpen] = useState(false);
  const [regenSectionId, setRegenSectionId] = useState('');
  const [regenInstruction, setRegenInstruction] = useState('');
  const [qualityOpen, setQualityOpen] = useState(false);

  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [selectedText, setSelectedText] = useState('');
  const [aiAction, setAiAction] = useState<
    | 'improve_writing'
    | 'rewrite'
    | 'summarize'
    | 'expand'
    | 'fix_grammar'
    | 'simplify'
    | 'formalize'
    | 'continue_writing'
    | 'create_questions'
  >('improve_writing');
  const [aiResult, setAiResult] = useState('');

  const { data: docData, isLoading } = useQuery({
    queryKey: ['document', documentId],
    queryFn: () => documentService.getDocumentById(documentId!),
    enabled: Boolean(documentId),
  });

  const { data: versions = [] } = useQuery({
    queryKey: ['documentVersions', documentId, uid],
    queryFn: () => documentService.listVersions(documentId!, uid!),
    enabled: Boolean(documentId) && Boolean(uid) && historyOpen,
  });

  const { headings, words } = useMemo(() => extractOutlineAndMetrics(htmlContent), [htmlContent]);

  useEffect(() => {
    if (docData) {
      setTitle(docData.title);
      setHtmlContent(docData.htmlContent);
      setStatus(docData.status);
      setHeaderText(`${docData.title} • ${docData.normalizedModel?.identity?.institutionName || 'EduDoc AI'}`);
      setFooterText(docData.normalizedModel?.footerNote || 'Dibuat dengan EduDoc AI');
    }
  }, [docData]);

  useEffect(() => {
    if (!docData || !uid) return;
    if (title === docData.title && htmlContent === docData.htmlContent) return;
    const intervalMs = Math.max(10, userSettings?.autoSaveIntervalSec ?? 30) * 1000;
    const timer = window.setTimeout(async () => {
      try {
        await documentService.saveDocumentContent({
          documentId: docData.id,
          ownerId: uid,
          title,
          htmlContent,
          currentVersion: docData.currentVersion,
          createVersionSnapshot: false,
        });
        setLastAutoSavedAt(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
      } catch {
        // Silent auto-save fallback
      }
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [docData, htmlContent, title, uid, userSettings?.autoSaveIntervalSec]);

  const saveMutation = useMutation({
    mutationFn: async (createSnapshot: boolean) => {
      if (!docData || !uid) return;
      const nextVer = await documentService.saveDocumentContent({
        documentId: docData.id,
        ownerId: uid,
        title,
        htmlContent,
        currentVersion: docData.currentVersion,
        createVersionSnapshot: createSnapshot,
        changeNote: createSnapshot ? `Disimpan manual v${docData.currentVersion + 1}` : undefined,
      });
      await documentService.updateDocumentMeta(docData.id, { status });
      return nextVer;
    },
    onSuccess: (nextVer) => {
      toast.success(`Dokumen disimpan (v${nextVer ?? docData?.currentVersion}).`);
      queryClient.invalidateQueries({ queryKey: ['document', documentId] });
      queryClient.invalidateQueries({ queryKey: ['documentVersions', documentId] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan dokumen.');
    },
  });

  const handleExport = async (format: ExportFormat) => {
    if (!docData) return;
    setExportingFormat(format);
    try {
      const res = await documentService.exportDocument(docData.id, format, exportMode);
      toast.success(`File ${res.fileName} berhasil dibuat!`);
      queryClient.invalidateQueries({ queryKey: ['document', documentId] });
      if (res.base64Data) {
        downloadBase64File(res.base64Data, res.mimeType || 'application/octet-stream', res.fileName);
      } else if (res.downloadUrl) {
        window.open(res.downloadUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Gagal mengekspor ke ${format.toUpperCase()}.`);
    } finally {
      setExportingFormat(null);
    }
  };

  const refineMutation = useMutation({
    mutationFn: () =>
      documentService.refineText({
        documentId: documentId!,
        selectedText,
        action: aiAction,
        language: docData?.language || 'id',
      }),
    onSuccess: (res) => setAiResult(res.refinedText),
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Gagal menyempurnakan teks dengan AI.'),
  });

  const regenSectionMutation = useMutation({
    mutationFn: () =>
      documentService.regenerateSection({
        documentId: documentId!,
        sectionId: regenSectionId,
        customInstruction: regenInstruction,
      }),
    onSuccess: (res) => {
      setHtmlContent(res.htmlContent);
      setRegenOpen(false);
      setRegenInstruction('');
      toast.success(`Bagian "${res.section.heading}" berhasil di-regenerate (v${res.currentVersion})!`);
      queryClient.invalidateQueries({ queryKey: ['document', documentId] });
      queryClient.invalidateQueries({ queryKey: ['documentVersions', documentId] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Gagal melakukan regenerasi bagian.'),
  });

  const duplicateMutation = useMutation({
    mutationFn: () => documentService.duplicateDocument(docData!, uid!),
    onSuccess: (newId) => {
      toast.success('Dokumen berhasil diduplikasi.');
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      navigate(`/documents/${newId}`);
    },
  });

  const qualityReviewMutation = useMutation({
    mutationFn: () => documentService.reviewDocumentQuality(documentId!),
    onSuccess: (review) => {
      toast.success(`Review Mutu AI selesai: Skor ${review.overallScore}/100 (${review.grade})`);
      queryClient.invalidateQueries({ queryKey: ['document', documentId] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Gagal menjalankan AI Quality Review.'),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-2/3" />
        <Skeleton className="h-[560px] w-full rounded-2xl" />
      </div>
    );
  }

  if (!docData) {
    return (
      <div className="text-center py-16 space-y-3">
        <p className="text-lg font-semibold">Dokumen tidak ditemukan.</p>
        <Button asChild>
          <Link to="/documents">Kembali ke Dokumen Saya</Link>
        </Button>
      </div>
    );
  }

  const modDef = MODULE_MAP[docData.moduleType];

  return (
    <div className="space-y-5">
      {/* Workspace Header Bar */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-3 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <Link to="/documents" className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" />
            Dokumen Saya
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{modDef?.shortName || docData.moduleType}</Badge>
            <Badge variant="outline" className="font-mono">v{docData.currentVersion}</Badge>
            <span className="text-muted-foreground font-mono">{words.toLocaleString('id-ID')} kata</span>
            {lastAutoSavedAt && (
              <Badge variant="success">Auto-save {lastAutoSavedAt}</Badge>
            )}
          </div>
        </div>

        <div className="flex flex-col xl:flex-row xl:items-center gap-3">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="font-display text-base sm:text-lg font-bold flex-1 h-10 bg-surface/60"
            aria-label="Judul Dokumen"
          />

          <div className="flex flex-wrap items-center gap-1.5">
            <Select
              value={status}
              onChange={(e) => setStatus(e.target.value as DocumentStatus)}
              className="w-28 h-8.5 text-xs"
              aria-label="Status Dokumen"
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </Select>

            <Button
              size="sm"
              variant={showOutline ? 'secondary' : 'outline'}
              onClick={() => setShowOutline((v) => !v)}
              className="hidden xl:inline-flex"
            >
              <ListTree className="h-3.5 w-3.5" />
              Outline
            </Button>

            <Button
              size="sm"
              variant={viewMode === 'preview' ? 'secondary' : 'outline'}
              onClick={() => setViewMode(viewMode === 'preview' ? 'edit' : 'preview')}
            >
              {viewMode === 'preview' ? (
                <>
                  <PenTool className="h-3.5 w-3.5" /> Edit
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" /> Pratinjau A4
                </>
              )}
            </Button>

            {docData.moduleType === 'rubric' && (
              <Button
                size="sm"
                variant={viewMode === 'rubric' ? 'default' : 'outline'}
                onClick={() => setViewMode(viewMode === 'rubric' ? 'edit' : 'rubric')}
              >
                <Table2 className="h-3.5 w-3.5" />
                Rubrik Interaktif
              </Button>
            )}

            <Button size="sm" variant="outline" onClick={() => setHistoryOpen(true)}>
              <History className="h-3.5 w-3.5" />
              Versi
            </Button>

            {(docData.normalizedModel?.sections?.length ?? 0) > 0 && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setRegenSectionId(docData.normalizedModel.sections[0]?.id || '');
                  setRegenOpen(true);
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Regenerate
              </Button>
            )}

            <Button
              size="sm"
              variant="outline"
              onClick={() => duplicateMutation.mutate()}
              disabled={duplicateMutation.isPending}
              title="Duplikasi Dokumen"
            >
              <Copy className="h-3.5 w-3.5" />
            </Button>

            <Button size="sm" variant="outline" onClick={() => setQualityOpen(true)}>
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Mutu{docData.qualityReview ? ` (${docData.qualityReview.overallScore})` : ''}
            </Button>

            <Button size="sm" variant="outline" onClick={() => setExportOpen(true)}>
              <Download className="h-3.5 w-3.5" />
              Ekspor
            </Button>

            <Button size="sm" variant="ai" onClick={() => saveMutation.mutate(true)} loading={saveMutation.isPending}>
              {!saveMutation.isPending && <Save className="h-3.5 w-3.5" />}
              Simpan
            </Button>
          </div>
        </div>

        {/* Header & Footer Metadata Inputs */}
        <div className="grid gap-2 sm:grid-cols-2 pt-2 border-t border-border/70">
          <Input
            value={headerText}
            onChange={(e) => setHeaderText(e.target.value)}
            placeholder="Teks Header Dokumen..."
            className="h-8 text-xs bg-surface/50"
            aria-label="Header Dokumen"
          />
          <Input
            value={footerText}
            onChange={(e) => setFooterText(e.target.value)}
            placeholder="Teks Footer Dokumen..."
            className="h-8 text-xs bg-surface/50"
            aria-label="Footer Dokumen"
          />
        </div>
      </div>

      {/* Main Workspace Area: Optional Outline Rail + Editor Canvas */}
      <div className="flex flex-col xl:flex-row gap-6 items-start">
        {showOutline && viewMode !== 'rubric' && (
          <aside className="hidden xl:block w-60 shrink-0 rounded-2xl border border-border bg-card p-4 shadow-2xs sticky top-20 max-h-[75vh] overflow-y-auto no-print">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              Struktur Dokumen ({headings.length})
            </p>
            {headings.length === 0 ? (
              <p className="text-xs text-muted-foreground">Tambahkan Heading (H1–H3) untuk melihat navigasi dokumen.</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {headings.map((h, i) => (
                  <li
                    key={`${h.text}-${i}`}
                    className={`truncate text-muted-foreground hover:text-foreground ${
                      h.level === 1 ? 'font-semibold text-foreground' : h.level === 2 ? 'pl-2' : 'pl-4 text-[11px]'
                    }`}
                    title={h.text}
                  >
                    {h.text}
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}

        <div className="flex-1 min-w-0 w-full">
          {viewMode === 'rubric' && docData.moduleType === 'rubric' ? (
            <RubricInteractiveEditor
              initialRubric={docData.structuredContent as unknown as RubricOutput}
              onApplyRubric={(updatedRubric) => {
                const updatedModel = normalizeModuleOutput(
                  'rubric',
                  updatedRubric as unknown as Record<string, unknown>,
                  docData.normalizedModel.identity,
                );
                const nextHtml = renderNormalizedModelToHtml(updatedModel);
                setHtmlContent(nextHtml);
                setViewMode('edit');
                toast.success('Tabel rubrik diterapkan ke dokumen! Klik Simpan untuk menyimpan ke Firestore.');
              }}
            />
          ) : viewMode === 'edit' ? (
            <div className="max-w-[860px] mx-auto">
              <SmartDocumentEditor
                content={htmlContent}
                headerText={headerText}
                footerText={footerText}
                onChange={setHtmlContent}
                onRequestAIRefine={(txt) => {
                  setSelectedText(txt);
                  setAiResult('');
                  setAiDialogOpen(true);
                }}
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-border bg-white dark:bg-card p-8 sm:p-12 shadow-sm max-w-[860px] mx-auto">
              <div className="flex justify-end mb-4 no-print">
                <Button variant="outline" size="sm" onClick={() => window.print()}>
                  <Printer className="h-4 w-4" />
                  Cetak / Print PDF Browser
                </Button>
              </div>
              <article className="edudoc-prose" dangerouslySetInnerHTML={{ __html: sanitizeDocumentHtml(htmlContent) }} />
            </div>
          )}
        </div>
      </div>

      {/* Export Dialog */}
      <Dialog open={exportOpen} onOpenChange={setExportOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Pratinjau & Ekspor Dokumen</DialogTitle>
            <DialogDescription>
              Periksa pratinjau dokumen di bawah lalu pilih format ekspor (dirender & divalidasi biner di backend).
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-border bg-white dark:bg-surface p-4 max-h-48 overflow-y-auto mb-3 text-xs">
            <article className="edudoc-prose scale-[0.95] origin-top-left" dangerouslySetInnerHTML={{ __html: sanitizeDocumentHtml(htmlContent) }} />
          </div>
          {['assessment', 'question-bank', 'quiz', 'hots-questions'].includes(docData.moduleType) && (
            <FormField className="mb-3">
              <Label>Mode Ekspor Asesmen / Soal</Label>
              <Select value={exportMode} onChange={(e) => setExportMode(e.target.value as ExportMode)}>
                <option value="full_with_explanations">Dokumen Soal Beserta Kunci & Pembahasan</option>
                <option value="questions_only">Dokumen Soal Tanpa Jawaban (Siap Cetak Siswa)</option>
                <option value="answer_key_only">Dokumen Kunci Jawaban & Penskoran Saja</option>
              </Select>
            </FormField>
          )}
          <div className="space-y-2">
            {ALL_EXPORTS.map((item) => {
              const existing = docData.exports?.[item.format];
              const isBusy = exportingFormat === item.format;
              return (
                <div
                  key={item.format}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 hover:bg-surface/60 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface border border-border shrink-0">
                      <FileTypeIcon format={item.format} className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{item.label}</p>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                      {existing && (
                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                          Terakhir diekspor: {(existing.sizeBytes / 1024).toFixed(1)} KB
                        </p>
                      )}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => handleExport(item.format)}
                    disabled={exportingFormat !== null}
                    loading={isBusy}
                  >
                    {!isBusy && <Download className="h-3.5 w-3.5" />}
                    {isBusy ? 'Merender...' : 'Unduh'}
                  </Button>
                </div>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      {/* Version History Dialog */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Riwayat Versi Dokumen</DialogTitle>
            <DialogDescription>Pulihkan versi sebelumnya kapan saja tanpa kehilangan pekerjaan Anda.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {versions.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">Belum ada riwayat versi tersimpan.</p>
            ) : (
              versions.map((v) => (
                <div key={v.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">Versi {v.versionNumber}</p>
                    <p className="text-xs text-muted-foreground truncate">{v.changeNote}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(v.createdAt).toLocaleString('id-ID')}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setTitle(v.title);
                      setHtmlContent(v.htmlContent);
                      setHistoryOpen(false);
                      toast.success(`Versi ${v.versionNumber} dimuat ke editor. Klik Simpan untuk menerapkan.`);
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Pulihkan
                  </Button>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* AI Quality Review Dialog */}
      <Dialog open={qualityOpen} onOpenChange={setQualityOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              AI Educational Quality Reviewer (9 Dimensi Mutu)
            </DialogTitle>
            <DialogDescription>
              Audit otomatis kelengkapan konten, keselarasan tujuan, asesmen, tingkat kognitif, kunci jawaban, dan klaim yang perlu diverifikasi guru.
            </DialogDescription>
          </DialogHeader>

          {!docData.qualityReview ? (
            <div className="py-6 text-center space-y-3">
              <p className="text-sm text-muted-foreground">
                Dokumen ini belum ditinjau oleh AI Quality Reviewer.
              </p>
              <Button variant="ai" onClick={() => qualityReviewMutation.mutate()} loading={qualityReviewMutation.isPending}>
                {!qualityReviewMutation.isPending && <Sparkles className="h-4 w-4" />}
                Jalankan Audit Mutu AI Sekarang
              </Button>
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/40 p-4">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Predikat Mutu: {docData.qualityReview.grade}
                  </p>
                  <p className="text-muted-foreground">
                    Ditinjau dengan {docData.qualityReview.modelUsed} •{' '}
                    {new Date(docData.qualityReview.reviewedAt).toLocaleString('id-ID')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display text-3xl font-bold text-primary tabular-nums">{docData.qualityReview.overallScore}</p>
                  <p className="text-[10px] text-muted-foreground">dari 100</p>
                </div>
              </div>

              {docData.qualityReview.unverifiedClaims.length > 0 && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 space-y-1">
                  <p className="font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Perlu Verifikasi Guru ({docData.qualityReview.unverifiedClaims.length})
                  </p>
                  <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                    {docData.qualityReview.unverifiedClaims.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}

              {docData.qualityReview.strengths.length > 0 && (
                <div className="space-y-1">
                  <p className="font-semibold text-foreground flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Kekuatan Dokumen
                  </p>
                  <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                    {docData.qualityReview.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              {docData.qualityReview.issues.length > 0 && (
                <div className="space-y-2">
                  <p className="font-semibold text-foreground">Rekomendasi Perbaikan ({docData.qualityReview.issues.length})</p>
                  {docData.qualityReview.issues.map((issue, idx) => (
                    <div key={idx} className="rounded-xl border border-border p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">{issue.sectionHeading}</span>
                        <Badge variant={issue.severity === 'high' ? 'destructive' : 'warning'}>
                          {issue.severity}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground">{issue.description}</p>
                      <p className="text-foreground"><strong>Saran:</strong> {issue.suggestedFix}</p>
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => {
                          setQualityOpen(false);
                          setRegenSectionId(issue.sectionId);
                          setRegenInstruction(issue.suggestedFix);
                          setRegenOpen(true);
                        }}
                      >
                        <RefreshCw className="h-3 w-3" />
                        Perbaiki Bagian Ini dengan AI
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <DialogFooter>
                <Button variant="outline" onClick={() => qualityReviewMutation.mutate()} loading={qualityReviewMutation.isPending}>
                  Tinjau Ulang
                </Button>
                <Button onClick={() => setQualityOpen(false)}>Tutup</Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Regenerate Per-Section Dialog */}
      <Dialog open={regenOpen} onOpenChange={setRegenOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4 text-primary" />
              Regenerate Bagian Dokumen dengan AI
            </DialogTitle>
            <DialogDescription>
              Pilih bagian spesifik untuk disusun ulang oleh Gemini AI tanpa mengubah bagian lainnya.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <FormField>
              <Label>Pilih Bagian Dokumen</Label>
              <Select value={regenSectionId} onChange={(e) => setRegenSectionId(e.target.value)}>
                {(docData.normalizedModel?.sections ?? []).map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.heading}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField>
              <Label>Instruksi Penyesuaian (Opsional)</Label>
              <Textarea
                rows={3}
                value={regenInstruction}
                onChange={(e) => setRegenInstruction(e.target.value)}
                placeholder="Contoh: Tambahkan aktivitas diskusi berpasangan dan rubrik penilaian singkat..."
              />
            </FormField>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRegenOpen(false)}>Batal</Button>
            <Button variant="ai" disabled={!regenSectionId} loading={regenSectionMutation.isPending} onClick={() => regenSectionMutation.mutate()}>
              {!regenSectionMutation.isPending && <Sparkles className="h-4 w-4" />}
              Regenerate Bagian Ini
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AI Inline Refine Dialog */}
      <Dialog open={aiDialogOpen} onOpenChange={setAiDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Sempurnakan Bagian Teks dengan AI
            </DialogTitle>
            <DialogDescription>
              Tempel atau blok paragraf dari dokumen untuk ditulis ulang, diperluas, atau disederhanakan.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <FormField>
              <Label>Aksi AI</Label>
              <Select value={aiAction} onChange={(e) => setAiAction(e.target.value as typeof aiAction)}>
                <option value="improve_writing">Improve Writing (Tingkatkan Kualitas Tulisan)</option>
                <option value="rewrite">Rewrite Paragraph (Tulis Ulang Paragraf)</option>
                <option value="summarize">Summarize (Ringkas Konten)</option>
                <option value="expand">Expand Content (Perluas & Tambah Contoh)</option>
                <option value="fix_grammar">Fix Grammar (Perbaiki EYD & Tata Bahasa)</option>
                <option value="simplify">Simplify Language (Sederhanakan Bahasa)</option>
                <option value="continue_writing">Continue Writing (Lanjutkan Penulisan)</option>
                <option value="formalize">Formalize (Bahasa Formal Akademis)</option>
                <option value="create_questions">Buat 3 Pertanyaan Latihan dari Teks Ini</option>
              </Select>
            </FormField>
            <FormField>
              <Label>Teks yang Dipilih</Label>
              <Textarea
                rows={4}
                value={selectedText}
                onChange={(e) => setSelectedText(e.target.value)}
                placeholder="Blok teks di editor sebelum menekan tombol AI, atau tempel di sini..."
              />
            </FormField>
            {aiResult && (
              <FormField>
                <Label>Hasil Penyempurnaan AI</Label>
                <Textarea rows={5} value={aiResult} onChange={(e) => setAiResult(e.target.value)} />
              </FormField>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAiDialogOpen(false)}>Tutup</Button>
            {aiResult ? (
              <Button
                variant="ai"
                onClick={() => {
                  setHtmlContent((prev) => `${prev}\n<p>${aiResult.replace(/\n/g, '<br />')}</p>`);
                  setAiDialogOpen(false);
                  toast.success('Hasil AI ditambahkan ke dokumen.');
                }}
              >
                Tambahkan ke Dokumen
              </Button>
            ) : (
              <Button
                variant="ai"
                disabled={selectedText.trim().length < 5}
                loading={refineMutation.isPending}
                onClick={() => refineMutation.mutate()}
              >
                {refineMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Proses dengan Gemini AI
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
