import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
  LayoutGrid,
  List,
  MoreHorizontal,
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
import {
  ConfirmDialog,
  EmptyState,
  FilterBar,
  PageContainer,
  PageHeader,
} from '@/components/common/CommonUI';
import { ModuleIcon } from '@/components/common/ModuleIcon';
import { Button, ButtonGroup, IconButton } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FormField, Input, Label, SearchInput, Select } from '@/components/ui/input';
import { Badge, Skeleton, StatusBadge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
  if (range === 'today') return date.toDateString() === now.toDateString();
  if (range === '7d') return now.getTime() - date.getTime() <= 7 * 24 * 60 * 60 * 1000;
  if (range === '30d') return now.getTime() - date.getTime() <= 30 * 24 * 60 * 60 * 1000;
  if (range === 'this_month') {
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  }
  return true;
}

export function DocumentsPage() {
  const { firebaseUser, userRecord, userProfile } = useAuthStore();
  const uid = firebaseUser?.uid;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [category, setCategory] = useState<ModuleCategory | 'all'>('all');
  const [status, setStatus] = useState<DocumentStatus | 'all'>(
    (searchParams.get('status') as DocumentStatus) || 'all',
  );
  const [dateRange, setDateRange] = useState<DateRangeFilter>('all');
  const [sortBy, setSortBy] = useState<DocumentSortOption>('updatedAt_desc');
  const [favoritesOnly, setFavoritesOnly] = useState(searchParams.get('favorites') === '1');
  const [search, setSearch] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [extraPages, setExtraPages] = useState<TeachingDocument[]>([]);
  const [nextCursor, setNextCursor] = useState<DocumentSnapshot | null>(null);
  const [hasMorePages, setHasMorePages] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<TeachingDocument | null>(null);
  const [renameTarget, setRenameTarget] = useState<TeachingDocument | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newModule, setNewModule] = useState<GeneratorModuleId>('modul-ajar');
  const [newSubject, setNewSubject] = useState('');
  const [newGrade, setNewGrade] = useState('Kelas 10');

  useEffect(() => {
    const paramStatus = searchParams.get('status') as DocumentStatus | null;
    const paramFav = searchParams.get('favorites') === '1';
    setFavoritesOnly(paramFav);
    setStatus(paramStatus && ['draft', 'published', 'archived'].includes(paramStatus) ? paramStatus : 'all');
  }, [searchParams]);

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
      if (!matchesDateRange(d.updatedAt || d.createdAt, dateRange)) return false;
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

  const renderActionMenu = (docItem: TeachingDocument) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton label="Menu aksi dokumen" className="h-8 w-8">
          <MoreHorizontal className="h-4 w-4" />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => navigate(`/documents/${docItem.id}`)}>
          <Eye className="h-3.5 w-3.5" />
          Buka di Smart Editor
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            setRenameTarget(docItem);
            setRenameValue(docItem.title);
          }}
        >
          <Edit3 className="h-3.5 w-3.5" />
          Ubah Nama
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => duplicateMutation.mutate(docItem)}>
          <Copy className="h-3.5 w-3.5" />
          Duplikasi Dokumen
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onSelect={() => setDeleteTarget(docItem)}>
          <Trash2 className="h-3.5 w-3.5" />
          Hapus Permanen
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <PageContainer>
      <PageHeader
        title={favoritesOnly ? 'Dokumen Favorit' : status === 'draft' ? 'Dokumen Draft' : 'Dokumen Saya'}
        description="Kelola seluruh perangkat ajar tersimpan di Cloud Firestore: cari, filter, ubah status, duplikasi, atau sunting di Smart Editor."
        badge={<Badge variant="secondary">{filteredAndSorted.length} dokumen</Badge>}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(true)}>
              <FilePlus2 className="h-4 w-4" />
              Dokumen Manual
            </Button>
            <Button asChild variant="ai">
              <Link to="/generators">
                <Sparkles className="h-4 w-4" />
                Buat dengan AI
              </Link>
            </Button>
          </div>
        }
      />

      <FilterBar>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari judul, mapel, topik, tag..."
            className="lg:col-span-2"
          />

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
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border/80">
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={favoritesOnly ? 'default' : 'outline'}
              onClick={() => setFavoritesOnly((v) => !v)}
            >
              <Star className={`h-3.5 w-3.5 ${favoritesOnly ? 'fill-current' : ''}`} />
              {favoritesOnly ? 'Hanya Favorit' : 'Filter Favorit'}
            </Button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="hidden sm:inline">Per halaman:</span>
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

            <ButtonGroup>
              <Button
                type="button"
                size="xs"
                variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                onClick={() => setViewMode('list')}
                aria-label="Tampilan Daftar"
              >
                <List className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                size="xs"
                variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                onClick={() => setViewMode('grid')}
                aria-label="Tampilan Grid"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </Button>
            </ButtonGroup>
          </div>
        </div>
      </FilterBar>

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
          description="Buat dokumen baru secara manual atau gunakan 15 generator AI untuk menyusun Modul Ajar, RPP, LKPD, dan Asesmen."
          action={
            <>
              <Button variant="outline" onClick={() => setCreateOpen(true)}>Buat Manual</Button>
              <Button asChild variant="ai"><Link to="/generators">Buat dengan AI</Link></Button>
            </>
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAndSorted.map((docItem) => {
            const mod = MODULE_MAP[docItem.moduleType];
            return (
              <Card key={docItem.id} interactive className="flex flex-col justify-between">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary shrink-0">
                      <ModuleIcon name={mod?.icon || 'FileText'} className="h-5 w-5" />
                    </div>
                    <div className="flex items-center gap-1">
                      <IconButton
                        label="Tandai favorit"
                        className="h-8 w-8"
                        onClick={() => toggleFavorite.mutate(docItem)}
                      >
                        <Star
                          className={`h-4 w-4 ${docItem.isFavorite ? 'fill-amber-400 text-amber-500' : 'text-muted-foreground'}`}
                        />
                      </IconButton>
                      {renderActionMenu(docItem)}
                    </div>
                  </div>

                  <div>
                    <Link
                      to={`/documents/${docItem.id}`}
                      className="font-display font-semibold text-sm text-foreground hover:text-primary line-clamp-2"
                    >
                      {docItem.title}
                    </Link>
                    <p className="text-xs text-muted-foreground mt-1">
                      {docItem.subject} • {docItem.gradeLevel}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-border/70">
                    <StatusBadge status={docItem.status} />
                    <span className="text-[11px] text-muted-foreground">
                      {new Date(docItem.updatedAt).toLocaleDateString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-surface/80 text-xs text-muted-foreground">
                <tr>
                  <th className="text-left p-3.5 font-semibold">Dokumen</th>
                  <th className="text-left p-3.5 font-semibold hidden md:table-cell">Kategori & Mapel</th>
                  <th className="text-left p-3.5 font-semibold">Status</th>
                  <th className="text-left p-3.5 font-semibold hidden lg:table-cell">Diperbarui</th>
                  <th className="text-right p-3.5 font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/80">
                {filteredAndSorted.map((docItem) => {
                  const mod = MODULE_MAP[docItem.moduleType];
                  return (
                    <tr key={docItem.id} className="hover:bg-muted/35 transition-colors">
                      <td className="p-3.5">
                        <div className="flex items-start gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-primary shrink-0">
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
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(docItem.updatedAt).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </td>

                      <td className="p-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <IconButton
                            label="Favorit"
                            className="h-8 w-8"
                            onClick={() => toggleFavorite.mutate(docItem)}
                          >
                            <Star
                              className={`h-4 w-4 ${docItem.isFavorite ? 'fill-amber-400 text-amber-500' : 'text-muted-foreground'}`}
                            />
                          </IconButton>
                          <Button asChild size="xs" variant="outline">
                            <Link to={`/documents/${docItem.id}`}>
                              <Eye className="h-3.5 w-3.5" />
                              Buka
                            </Link>
                          </Button>
                          {renderActionMenu(docItem)}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {hasMorePages && (
              <div className="p-4 border-t border-border text-center">
                <Button variant="outline" size="sm" onClick={handleLoadMore} loading={loadingMore}>
                  {loadingMore ? 'Memuat...' : 'Muat Lebih Banyak Dokumen'}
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
          <div className="space-y-3.5">
            <FormField>
              <Label>Judul Dokumen *</Label>
              <Input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Contoh: Modul Ajar Matematika — Fungsi Kuadrat"
              />
            </FormField>
            <FormField>
              <Label>Jenis Dokumen</Label>
              <Select value={newModule} onChange={(e) => setNewModule(e.target.value as GeneratorModuleId)}>
                {GENERATOR_MODULES.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </Select>
            </FormField>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField>
                <Label>Mata Pelajaran</Label>
                <Input value={newSubject} onChange={(e) => setNewSubject(e.target.value)} placeholder="Matematika" />
              </FormField>
              <FormField>
                <Label>Kelas / Fase</Label>
                <Input value={newGrade} onChange={(e) => setNewGrade(e.target.value)} placeholder="Kelas 10" />
              </FormField>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Batal</Button>
            <Button
              variant="ai"
              disabled={newTitle.trim().length < 2}
              loading={createManualMutation.isPending}
              onClick={() => createManualMutation.mutate()}
            >
              {!createManualMutation.isPending && <FileText className="h-4 w-4" />}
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
          <FormField>
            <Label>Judul Baru</Label>
            <Input value={renameValue} onChange={(e) => setRenameValue(e.target.value)} autoFocus />
          </FormField>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameTarget(null)}>Batal</Button>
            <Button
              disabled={renameValue.trim().length < 2}
              loading={renameMutation.isPending}
              onClick={() => {
                if (renameTarget) renameMutation.mutate({ id: renameTarget.id, title: renameValue });
              }}
            >
              Simpan Judul
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
    </PageContainer>
  );
}
