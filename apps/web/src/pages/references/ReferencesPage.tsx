import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Download,
  Edit3,
  Eye,
  FileSearch,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  GENERATOR_MODULES,
  type GeneratorModuleId,
  type UploadedReference,
} from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { catalogService } from '@/services/catalogService';
import {
  ConfirmDialog,
  EmptyState,
  FileTypeIcon,
  FilterBar,
  PageContainer,
  PageHeader,
} from '@/components/common/CommonUI';
import { Button, IconButton } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge, Skeleton, StatusBadge } from '@/components/ui/badge';
import { FormField, Input, Label, SearchInput, Select } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const REFERENCE_CATEGORIES = [
  'Kurikulum & CP',
  'Buku Ajar & Materi',
  'Silabus & Prota',
  'Bank Soal & Evaluasi',
  'Data & Tabel (XLSX)',
  'Lainnya',
];

function getExtFromName(name: string): string {
  return name.split('.').pop()?.toLowerCase() || 'file';
}

export function ReferencesPage() {
  const uid = useAuthStore((s) => s.firebaseUser?.uid);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [uploadCategory, setUploadCategory] = useState(REFERENCE_CATEGORIES[0]!);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [previewTarget, setPreviewTarget] = useState<UploadedReference | null>(null);
  const [renameTarget, setRenameTarget] = useState<UploadedReference | null>(null);
  const [renameName, setRenameName] = useState('');
  const [renameCategory, setRenameCategory] = useState(REFERENCE_CATEGORIES[0]!);
  const [deleteTarget, setDeleteTarget] = useState<UploadedReference | null>(null);

  const [generateFromRef, setGenerateFromRef] = useState<UploadedReference | null>(null);
  const [selectedGenerator, setSelectedGenerator] = useState<GeneratorModuleId>('modul-ajar');

  const { data: references = [], isLoading } = useQuery({
    queryKey: ['references', uid],
    queryFn: () => catalogService.listReferences(uid!),
    enabled: Boolean(uid),
  });

  const renameMutation = useMutation({
    mutationFn: ({ id, fileName, category }: { id: string; fileName: string; category: string }) =>
      catalogService.renameReference(id, fileName, category),
    onSuccess: () => {
      toast.success('Referensi berhasil diperbarui.');
      setRenameTarget(null);
      queryClient.invalidateQueries({ queryKey: ['references', uid] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (item: UploadedReference) => catalogService.deleteReference(item),
    onSuccess: () => {
      toast.success('Referensi berhasil dihapus.');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['references', uid] });
    },
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uid) return;
    setUploading(true);
    try {
      await catalogService.uploadAndProcessReference(uid, file, uploadCategory);
      toast.success(`"${file.name}" berhasil diekstrak dan diringkas oleh AI!`);
      queryClient.invalidateQueries({ queryKey: ['references', uid] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengunggah dokumen referensi.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDownloadOriginal = async (item: UploadedReference) => {
    try {
      const url = await catalogService.getReferenceDownloadUrl(item.storagePath);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      toast.error('File asli hanya dapat diunduh apabila Firebase Storage aktif.');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return references.filter((item) => {
      const catOk = categoryFilter === 'all' || (item.category || 'Lainnya') === categoryFilter;
      const qOk =
        !q ||
        item.fileName.toLowerCase().includes(q) ||
        (item.summary || '').toLowerCase().includes(q) ||
        item.keyTopics.some((t) => t.toLowerCase().includes(q));
      return catOk && qOk;
    });
  }, [categoryFilter, references, search]);

  return (
    <PageContainer>
      <PageHeader
        title="Reference Manager & AI Document Reader"
        description="Unggah PDF, DOCX, XLSX, atau TXT (maks. 10MB) dengan isolasi kepemilikan per pengguna. Gunakan langsung sebagai konteks akurat untuk AI."
        badge={<Badge variant="secondary">{filtered.length} referensi</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
              className="w-44 h-10 text-xs"
              aria-label="Kategori Upload"
            >
              {REFERENCE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.xlsx,.txt,.md"
              className="hidden"
              onChange={handleFileChange}
            />
            <Button variant="ai" onClick={() => fileInputRef.current?.click()} loading={uploading}>
              {!uploading && <Upload className="h-4 w-4" />}
              {uploading ? 'Mengekstrak...' : 'Unggah File'}
            </Button>
          </div>
        }
      />

      <FilterBar className="flex flex-col sm:flex-row gap-3 space-y-0">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Cari nama file, ringkasan, atau topik kunci..."
          className="flex-1 max-w-md"
        />
        <Select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="sm:w-52"
        >
          <option value="all">Semua Kategori</option>
          {REFERENCE_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </Select>
      </FilterBar>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-44 rounded-xl" />
          <Skeleton className="h-44 rounded-xl" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FileSearch className="h-6 w-6" />}
          title="Belum ada dokumen referensi"
          description="Unggah CP Kurikulum, silabus, buku ajar, atau data evaluasi (PDF, DOCX, XLSX, TXT) untuk dijadikan konteks AI."
          action={
            <Button variant="ai" onClick={() => fileInputRef.current?.click()} loading={uploading}>
              <Upload className="h-4 w-4" />
              Unggah File Pertama
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface border border-border shrink-0">
                    <FileTypeIcon format={getExtFromName(item.fileName)} className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <Badge variant="outline" className="text-[10px]">Materi Pengguna</Badge>
                      <Badge variant="secondary" className="text-[10px]">{item.category || 'Kurikulum & CP'}</Badge>
                      <StatusBadge status={item.status} />
                    </div>
                    <CardTitle className="text-sm truncate">{item.fileName}</CardTitle>
                    <CardDescription className="text-xs">
                      {(item.sizeBytes / 1024).toFixed(1)} KB • {item.pageCount || 1} hal/sheet
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                  {item.summary || item.errorMessage || 'Sedang memproses ekstraksi teks...'}
                </p>

                {item.keyTopics.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {item.keyTopics.map((topic) => (
                      <Badge key={topic} variant="outline" className="text-[10px]">
                        {topic}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border/70">
                  {item.status === 'ready' ? (
                    <Button
                      size="xs"
                      variant="ai"
                      onClick={() => {
                        setGenerateFromRef(item);
                        setSelectedGenerator('modul-ajar');
                      }}
                    >
                      <Sparkles className="h-3 w-3" />
                      Buat Dokumen AI
                    </Button>
                  ) : (
                    <span />
                  )}

                  <div className="flex items-center gap-0.5">
                    <IconButton label="Pratinjau Teks" className="h-8 w-8" onClick={() => setPreviewTarget(item)}>
                      <Eye className="h-4 w-4" />
                    </IconButton>
                    <IconButton
                      label="Ubah Nama & Kategori"
                      className="h-8 w-8"
                      onClick={() => {
                        setRenameTarget(item);
                        setRenameName(item.fileName);
                        setRenameCategory(item.category || REFERENCE_CATEGORIES[0]!);
                      }}
                    >
                      <Edit3 className="h-4 w-4" />
                    </IconButton>
                    <IconButton label="Unduh File Asli" className="h-8 w-8" onClick={() => handleDownloadOriginal(item)}>
                      <Download className="h-4 w-4" />
                    </IconButton>
                    <IconButton
                      label="Hapus Referensi"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => setDeleteTarget(item)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </IconButton>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Preview Reference Dialog */}
      <Dialog open={Boolean(previewTarget)} onOpenChange={(o) => !o && setPreviewTarget(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{previewTarget?.fileName}</DialogTitle>
            <DialogDescription>
              Kategori: {previewTarget?.category || 'Umum'} • {previewTarget?.pageCount || 1} halaman/sheet
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs">
            <div className="rounded-xl bg-secondary/40 p-3.5">
              <p className="font-semibold mb-1 text-foreground">Ringkasan AI:</p>
              <p className="text-muted-foreground leading-relaxed">{previewTarget?.summary || '-'}</p>
            </div>
            <div>
              <p className="font-semibold mb-1.5 text-foreground">Teks Hasil Ekstraksi:</p>
              <div className="max-h-72 overflow-y-auto rounded-xl border border-border bg-surface p-3.5 whitespace-pre-wrap font-mono text-[11px]">
                {previewTarget?.extractedText || 'Belum ada teks terekstrak.'}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => previewTarget && handleDownloadOriginal(previewTarget)}>
              <Download className="h-3.5 w-3.5" />
              Unduh File Asli
            </Button>
            <Button onClick={() => setPreviewTarget(null)}>Tutup</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rename Dialog */}
      <Dialog open={Boolean(renameTarget)} onOpenChange={(o) => !o && setRenameTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ubah Nama & Kategori Referensi</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <FormField>
              <Label>Nama Referensi</Label>
              <Input value={renameName} onChange={(e) => setRenameName(e.target.value)} />
            </FormField>
            <FormField>
              <Label>Kategori</Label>
              <Select value={renameCategory} onChange={(e) => setRenameCategory(e.target.value)}>
                {REFERENCE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </FormField>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameTarget(null)}>Batal</Button>
            <Button
              disabled={!renameName.trim()}
              loading={renameMutation.isPending}
              onClick={() =>
                renameTarget &&
                renameMutation.mutate({ id: renameTarget.id, fileName: renameName, category: renameCategory })
              }
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Generate From Reference Dialog */}
      <Dialog open={Boolean(generateFromRef)} onOpenChange={(o) => !o && setGenerateFromRef(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Buat Dokumen Baru dari Referensi</DialogTitle>
            <DialogDescription>
              Gunakan <strong>{generateFromRef?.fileName}</strong> sebagai sumber konteks AI.
            </DialogDescription>
          </DialogHeader>
          <FormField>
            <Label>Pilih Generator AI</Label>
            <Select value={selectedGenerator} onChange={(e) => setSelectedGenerator(e.target.value as GeneratorModuleId)}>
              {GENERATOR_MODULES.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </Select>
          </FormField>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGenerateFromRef(null)}>Batal</Button>
            <Button
              variant="ai"
              onClick={() => {
                if (!generateFromRef) return;
                navigate(`/generators/${selectedGenerator}?referenceId=${generateFromRef.id}`);
              }}
            >
              <Sparkles className="h-4 w-4" />
              Lanjutkan ke Generator
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Dokumen Referensi?"
        description={`File "${deleteTarget?.fileName}" akan dihapus permanen dari daftar referensi Anda.`}
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget);
        }}
      />
    </PageContainer>
  );
}
