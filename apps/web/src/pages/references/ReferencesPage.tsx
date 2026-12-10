import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Download,
  Edit3,
  Eye,
  FileSearch,
  Loader2,
  Search,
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
import { ConfirmDialog, EmptyState, PageHeader } from '@/components/common/CommonUI';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge, Skeleton } from '@/components/ui/badge';
import { Input, Label, Select } from '@/components/ui/input';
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
      toast.success('Referensi berhasil dihapus dari Storage dan Firestore.');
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
      toast.error('Gagal mengambil tautan unduh dari Firebase Storage.');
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
    <div>
      <PageHeader
        title="Reference Manager & AI Document Reader"
        description="Unggah PDF, DOCX, XLSX, atau TXT (maks 10MB) dengan isolasi pengguna ketat. Ekstrak teks otomatis dan gunakan langsung sebagai konteks AI."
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
            <Button onClick={() => fileInputRef.current?.click()} disabled={uploading}>
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {uploading ? 'Mengekstrak...' : 'Unggah File'}
            </Button>
          </div>
        }
      />

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama file, ringkasan, atau topik kunci..."
            className="pl-9"
          />
        </div>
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
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FileSearch className="h-6 w-6" />}
          title="Belum ada dokumen referensi"
          description="Unggah file PDF, DOCX, XLSX, atau TXT (CP Kurikulum, silabus, buku ajar, atau data nilai). AI akan mengekstrak teksnya secara otomatis."
          action={
            <Button onClick={() => fileInputRef.current?.click()} disabled={uploading}>
              <Upload className="h-4 w-4" />
              Unggah File Pertama
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => (
            <Card key={item.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Badge variant="outline" className="text-[10px]">
                        {item.category || 'Kurikulum & CP'}
                      </Badge>
                      <Badge
                        variant={
                          item.status === 'ready'
                            ? 'success'
                            : item.status === 'failed'
                              ? 'destructive'
                              : 'warning'
                        }
                      >
                        {item.status}
                      </Badge>
                    </div>
                    <CardTitle className="truncate">{item.fileName}</CardTitle>
                    <CardDescription>
                      {(item.sizeBytes / 1024).toFixed(1)} KB • {item.pageCount || 1} hal/sheet
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                  {item.summary || item.errorMessage || 'Sedang memproses ekstraksi teks...'}
                </p>

                {item.keyTopics.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {item.keyTopics.map((topic) => (
                      <Badge key={topic} variant="secondary" className="text-[10px]">
                        {topic}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
                  {item.status === 'ready' ? (
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => {
                        setGenerateFromRef(item);
                        setSelectedGenerator('modul-ajar');
                      }}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Buat Dokumen AI
                    </Button>
                  ) : (
                    <span />
                  )}

                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="ghost" onClick={() => setPreviewTarget(item)} title="Pratinjau Teks">
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        setRenameTarget(item);
                        setRenameName(item.fileName);
                        setRenameCategory(item.category || REFERENCE_CATEGORIES[0]!);
                      }}
                      title="Ubah Nama & Kategori"
                    >
                      <Edit3 className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => handleDownloadOriginal(item)} title="Unduh File Asli">
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-destructive"
                      onClick={() => setDeleteTarget(item)}
                      title="Hapus"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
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
            <div className="rounded-lg bg-secondary/40 p-3">
              <p className="font-semibold mb-1">Ringkasan AI:</p>
              <p className="text-muted-foreground">{previewTarget?.summary || '-'}</p>
            </div>
            <div>
              <p className="font-semibold mb-1">Teks Hasil Ekstraksi:</p>
              <div className="max-h-72 overflow-y-auto rounded-lg border border-border bg-muted/30 p-3 whitespace-pre-wrap font-mono text-[11px]">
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

      {/* Rename & Categorize Dialog */}
      <Dialog open={Boolean(renameTarget)} onOpenChange={(o) => !o && setRenameTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ubah Nama & Kategori Referensi</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Nama Referensi</Label>
              <Input value={renameName} onChange={(e) => setRenameName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Kategori</Label>
              <Select value={renameCategory} onChange={(e) => setRenameCategory(e.target.value)}>
                {REFERENCE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameTarget(null)}>Batal</Button>
            <Button
              disabled={!renameName.trim() || renameMutation.isPending}
              onClick={() =>
                renameTarget &&
                renameMutation.mutate({
                  id: renameTarget.id,
                  fileName: renameName,
                  category: renameCategory,
                })
              }
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create AI Document From Reference Dialog */}
      <Dialog open={Boolean(generateFromRef)} onOpenChange={(o) => !o && setGenerateFromRef(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Buat Dokumen Baru dari Referensi</DialogTitle>
            <DialogDescription>
              Pilih jenis dokumen pembelajaran yang ingin dibuat menggunakan <strong>{generateFromRef?.fileName}</strong> sebagai sumber konteks AI.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Pilih Generator AI</Label>
            <Select
              value={selectedGenerator}
              onChange={(e) => setSelectedGenerator(e.target.value as GeneratorModuleId)}
            >
              {GENERATOR_MODULES.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGenerateFromRef(null)}>Batal</Button>
            <Button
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
        description={`File "${deleteTarget?.fileName}" akan dihapus dari Firebase Storage dan daftar referensi Anda.`}
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget);
        }}
      />
    </div>
  );
}
