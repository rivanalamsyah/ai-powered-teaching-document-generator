import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { DocumentSnapshot } from 'firebase/firestore';
import {
  Calendar,
  Copy,
  Edit3,
  Eye,
  FilePlus2,
  FileText,
  FolderKanban,
  Loader2,
  MoreHorizontal,
  Search,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_LABELS_ID,
  GENERATOR_MODULES,
  MODULE_MAP,
  type CurriculumCode,
  type DocumentStatus,
  type EducationLevelCode,
  type GeneratorModuleId,
  type ModuleCategory,
  type TeachingDocument,
} from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { documentService, type DocumentSortOption } from '@/services/documentService';
import { ConfirmDialog, EmptyState, PageHeader } from '@/components/common/CommonUI';
import { ModuleIcon } from '@/components/common/ModuleIcon';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type DateRangeFilter = 'all' | 'today' | '7d' | '30d' | 'this_month';

function matchesDateRange(isoDate: string, range: DateRangeFilter): boolean {
  if (range === 'all') return true;
  const date = new Date(isoDate);
  const now = new Date();
  if (range === 'today') {
    return date.toDateString() === now.toDateString();
  }
  if (range === '7d') {
    return now.getTime() - date.getTime() <= 7 * 24 * 60 * 60 * 1000;
  }
  if (range === '30d') {
    return now.getTime() - date.getTime() <= 30 * 24 * 60 * 60 * 1000;
  }
  if (range === 'this_month') {
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  }
  return true;
}

export function DocumentsPage() {
  const { firebaseUser, userRecord, userProfile } = useAuthStore();
  const uid = firebaseUser?.uid;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Filter, sort, pagination states
  const [category, setCategory] = useState<ModuleCategory | 'all'>('all');
  const [status, setStatus] = useState<DocumentStatus | 'all'>('all');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('all');
  const [sortBy, setSortBy] = useState<DocumentSortOption>('updatedAt_desc');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [extraPages, setExtraPages] = useState<TeachingDocument[]>([]);
  const [nextCursor, setNextCursor] = useState<DocumentSnapshot | null>(null);
  const [hasMorePages, setHasMorePages] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // Dialog states
  const [deleteTarget, setDeleteTarget] = useState<TeachingDocument | null>(null);
  const [renameTarget, setRenameTarget] = useState<TeachingDocument | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Create blank/manual document modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newModule, setNewModule] = useState<GeneratorModuleId>('modul-ajar');
  const [newSubject, setNewSubject] = useState('');
  const [newGrade, setNewGrade] = useState('Kelas 10');

  const { data, isLoading } = useQuery({
    queryKey: ['documents', 'list', uid, category, status, favoritesOnly, pageSize],
    queryFn: async () => {
      const res = await documentService.listDocuments({
        ownerId: uid!,
        category,
        status,
        favoritesOnly,
        pageSize,
      });
      setExtraPages([]);
      setNextCursor(res.lastDoc);
      setHasMorePages(res.hasMore);
      return res;
    },
    enabled: Boolean(uid),
  });

  const handleLoadMore = async () => {
    if (!uid || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await documentService.listDocuments({
        ownerId: uid,
        category,
        status,
        favoritesOnly,
        pageSize,
        cursor: nextCursor,
      });
      setExtraPages((prev) => [...prev, ...res.items]);
      setNextCursor(res.lastDoc);
      setHasMorePages(res.hasMore);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memuat halaman berikutnya.');
    } finally {
      setLoadingMore(false);
    }
  };

  const createManualMutation = useMutation({
    mutationFn: () =>
      documentService.createManualDocument({
        ownerId: uid!,
        authorName: userRecord?.displayName || firebaseUser?.displayName || 'Pendidik',
        institutionName: userProfile?.institutionName || 'Satuan Pendidikan',
        moduleType: newModule,
        title: newTitle.trim(),
        subject: newSubject.trim() || 'Umum',
        gradeLevel: newGrade.trim() || 'Kelas 10',
        educationLevel: (userProfile?.educationLevelCode || 'sma') as EducationLevelCode,
        curriculum: (userProfile?.curriculumPreference || 'kurikulum_merdeka') as CurriculumCode,
        topic: newTitle.trim(),
      }),
    onSuccess: (docId) => {
      toast.success('Dokumen baru berhasil dibuat di Firestore.');
      setCreateOpen(false);
      setNewTitle('');
      setNewSubject('');
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      navigate(`/documents/${docId}`);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Gagal membuat dokumen.'),
  });

  const renameMutation = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => documentService.renameDocument(id, title),
    onSuccess: () => {
      toast.success('Nama dokumen berhasil diperbarui.');
      setRenameTarget(null);
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: DocumentStatus }) =>
      documentService.updateDocumentMeta(id, { status: nextStatus }),
    onSuccess: () => {
      toast.success('Status dokumen diperbarui.');
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });

  const toggleFavorite = useMutation({
    mutationFn: (docItem: TeachingDocument) =>
      documentService.updateDocumentMeta(docItem.id, { isFavorite: !docItem.isFavorite }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: (docItem: TeachingDocument) => documentService.duplicateDocument(docItem, uid!),
    onSuccess: (newId) => {
      toast.success('Dokumen berhasil diduplikasi.');
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      navigate(`/documents/${newId}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (docId: string) => documentService.deleteDocument(docId),
    onSuccess: () => {
      toast.success('Dokumen berhasil dihapus dari Firestore.');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });

  const allLoaded = useMemo(() => [...(data?.items ?? []), ...extraPages], [data?.items, extraPages]);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = allLoaded.filter((d) => {
      const dateOk = matchesDateRange(d.updatedAt || d.createdAt, dateRange);
      if (!dateOk) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.subject.toLowerCase().includes(q) ||
        d.topic.toLowerCase().includes(q) ||
        d.tags.some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'updatedAt_asc':
          return a.updatedAt.localeCompare(b.updatedAt);
        case 'createdAt_desc':
          return b.createdAt.localeCompare(a.createdAt);
        case 'title_asc':
          return a.title.localeCompare(b.title);
        case 'title_desc':
          return b.title.localeCompare(a.title);
        case 'updatedAt_desc':
        default:
          return b.updatedAt.localeCompare(a.updatedAt);
      }
    });
  }, [allLoaded, dateRange, search, sortBy]);

  return (
    <div>
      <PageHeader
        title="Manajemen Dokumen"
        description="Buat, cari, filter, urutkan, ubah nama, duplikasi, dan kelola seluruh dokumen pembelajaran Anda di Firestore."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(true)}>
              <FilePlus2 className="h-4 w-4" />
              Dokumen Manual
            </Button>
            <Button asChild>
              <Link to="/generators">
                <Sparkles className="h-4 w-4" />
                Buat dengan AI
              </Link>
            </Button>
          </div>
        }
      />

      {/* Filter & Sort Toolbar */}
      <Card className="mb-6">
        <CardContent className="p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul, mapel, topik, atau tag..."
              className="pl-9"
            />
          </div>

          <Select value={category} onChange={(e) => setCategory(e.target.value as ModuleCategory | 'all')}>
            <option value="all">Semua Kategori</option>
            <option value="perencanaan">{CATEGORY_LABELS_ID.perencanaan}</option>
            <option value="bahan_ajar">{CATEGORY_LABELS_ID.bahan_ajar}</option>
            <option value="asesmen">{CATEGORY_LABELS_ID.asesmen}</option>
            <option value="administrasi">{CATEGORY_LABELS_ID.administrasi}</option>
          </Select>

          <Select value={status} onChange={(e) => setStatus(e.target.value as DocumentStatus | 'all')}>
            <option value="all">Semua Status</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </Select>

          <Select value={dateRange} onChange={(e) => setDateRange(e.target.value as DateRangeFilter)}>
            <option value="all">Semua Tanggal</option>
            <option value="today">Hari Ini</option>
            <option value="7d">7 Hari Terakhir</option>
            <option value="30d">30 Hari Terakhir</option>
            <option value="this_month">Bulan Ini</option>
          </Select>

          <Select value={sortBy} onChange={(e) => setSortBy(e.target.value as DocumentSortOption)}>
            <option value="updatedAt_desc">Terbaru Diperbarui</option>
            <option value="updatedAt_asc">Terlama Diperbarui</option>
            <option value="createdAt_desc">Terbaru Dibuat</option>
            <option value="title_asc">Judul A – Z</option>
            <option value="title_desc">Judul Z – A</option>
          </Select>

          <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border">
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={favoritesOnly ? 'default' : 'outline'}
                onClick={() => setFavoritesOnly((v) => !v)}
              >
                <Star className={`h-3.5 w-3.5 ${favoritesOnly ? 'fill-current' : ''}`} />
                {favoritesOnly ? 'Hanya Favorit' : 'Filter Favorit'}
              </Button>
              <span className="text-xs text-muted-foreground">
                Menampilkan <strong>{filteredAndSorted.length}</strong> dokumen
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Per halaman:</span>
              <Select
                value={String(pageSize)}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="h-8 w-20 text-xs"
              >
                <option value="10">10</option>
                <option value="20">20</option>
                <option value="50">50</option>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Document Data Table */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-6 w-6" />}
          title="Belum ada dokumen ditemukan"
          description="Buat dokumen baru secara manual atau gunakan 15 generator AI untuk membuat Modul Ajar, RPP, LKPD, dan Asesmen."
          action={
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setCreateOpen(true)}>Buat Manual</Button>
              <Button asChild><Link to="/generators">Buat dengan AI</Link></Button>
            </div>
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
                <tr>
                  <th className="text-left p-3.5 font-medium">Dokumen</th>
                  <th className="text-left p-3.5 font-medium hidden md:table-cell">Kategori & Mapel</th>
                  <th className="text-left p-3.5 font-medium">Status</th>
                  <th className="text-left p-3.5 font-medium hidden lg:table-cell">Diperbarui</th>
                  <th className="text-right p-3.5 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredAndSorted.map((docItem) => {
                  const mod = MODULE_MAP[docItem.moduleType];
                  return (
                    <tr key={docItem.id} className="hover:bg-muted/30 transition-colors">
                      <td className="p-3.5">
                        <div className="flex items-start gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-primary shrink-0">
                            <ModuleIcon name={mod?.icon || 'FileText'} className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <Link
                              to={`/documents/${docItem.id}`}
                              className="font-semibold text-foreground hover:text-primary line-clamp-1"
                            >
                              {docItem.title}
                            </Link>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {mod?.shortName || docItem.moduleType} • v{docItem.currentVersion}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="p-3.5 hidden md:table-cell">
                        <p className="text-xs font-medium text-foreground">{docItem.subject}</p>
                        <p className="text-xs text-muted-foreground">
                          {CATEGORY_LABELS_ID[docItem.category]} • {docItem.gradeLevel}
                        </p>
                      </td>

                      <td className="p-3.5">
                        <Select
                          value={docItem.status}
                          onChange={(e) =>
                            statusMutation.mutate({
                              id: docItem.id,
                              nextStatus: e.target.value as DocumentStatus,
                            })
                          }
                          className="h-8 w-28 text-xs"
                          aria-label="Ubah Status Dokumen"
                        >
                          <option value="draft">Draft</option>
                          <option value="published">Published</option>
                          <option value="archived">Archived</option>
                        </Select>
                      </td>

                      <td className="p-3.5 hidden lg:table-cell text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(docItem.updatedAt).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </td>

                      <td className="p-3.5 text-right">
                        <div className="inline-flex items-center gap-1 relative">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => toggleFavorite.mutate(docItem)}
                            title="Favorit"
                          >
                            <Star
                              className={`h-4 w-4 ${docItem.isFavorite ? 'fill-amber-400 text-amber-500' : ''}`}
                            />
                          </Button>
                          <Button asChild size="sm" variant="outline">
                            <Link to={`/documents/${docItem.id}`}>
                              <Eye className="h-3.5 w-3.5" />
                              Buka
                            </Link>
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setOpenMenuId(openMenuId === docItem.id ? null : docItem.id)}
                            aria-label="Menu Aksi"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>

                          {openMenuId === docItem.id && (
                            <div className="absolute right-0 top-10 z-30 w-44 rounded-lg border border-border bg-card shadow-lg py-1 text-left">
                              <button
                                type="button"
                                className="w-full px-3 py-2 text-xs hover:bg-muted flex items-center gap-2 cursor-pointer"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setRenameTarget(docItem);
                                  setRenameValue(docItem.title);
                                }}
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                Ubah Nama
                              </button>
                              <button
                                type="button"
                                className="w-full px-3 py-2 text-xs hover:bg-muted flex items-center gap-2 cursor-pointer"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  duplicateMutation.mutate(docItem);
                                }}
                              >
                                <Copy className="h-3.5 w-3.5" />
                                Duplikasi
                              </button>
                              <button
                                type="button"
                                className="w-full px-3 py-2 text-xs text-destructive hover:bg-destructive/10 flex items-center gap-2 cursor-pointer"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setDeleteTarget(docItem);
                                }}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Hapus Permanen
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {hasMorePages && (
              <div className="p-4 border-t border-border text-center">
                <Button variant="outline" size="sm" onClick={handleLoadMore} disabled={loadingMore}>
                  {loadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Muat Lebih Banyak Dokumen
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Create Manual Document Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Buat Dokumen Pembelajaran Baru</DialogTitle>
            <DialogDescription>
              Buat dokumen kosong terstruktur di Firestore dan langsung sunting di Smart Document Editor.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Judul Dokumen *</Label>
              <Input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Contoh: Modul Ajar Matematika — Fungsi Kuadrat"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Jenis Dokumen</Label>
              <Select value={newModule} onChange={(e) => setNewModule(e.target.value as GeneratorModuleId)}>
                {GENERATOR_MODULES.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </Select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Mata Pelajaran</Label>
                <Input value={newSubject} onChange={(e) => setNewSubject(e.target.value)} placeholder="Matematika" />
              </div>
              <div className="space-y-1.5">
                <Label>Kelas / Fase</Label>
                <Input value={newGrade} onChange={(e) => setNewGrade(e.target.value)} placeholder="Kelas 10" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Batal</Button>
            <Button
              disabled={newTitle.trim().length < 2 || createManualMutation.isPending}
              onClick={() => createManualMutation.mutate()}
            >
              {createManualMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
              Buat & Buka Editor
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rename Document Dialog */}
      <Dialog open={Boolean(renameTarget)} onOpenChange={(open) => !open && setRenameTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ubah Nama Dokumen</DialogTitle>
            <DialogDescription>Perbarui judul dokumen pembelajaran Anda.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Judul Baru</Label>
            <Input value={renameValue} onChange={(e) => setRenameValue(e.target.value)} autoFocus />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameTarget(null)}>Batal</Button>
            <Button
              disabled={renameValue.trim().length < 2 || renameMutation.isPending}
              onClick={() => {
                if (renameTarget) renameMutation.mutate({ id: renameTarget.id, title: renameValue });
              }}
            >
              Simpan Judul
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Dokumen?"
        description={`Dokumen "${deleteTarget?.title}" akan dihapus secara permanen dari Firestore.`}
        confirmLabel="Hapus Permanen"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}
