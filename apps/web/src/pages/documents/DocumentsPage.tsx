import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Copy,
  FileText,
  FolderKanban,
  Search,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_LABELS_ID,
  MODULE_MAP,
  type DocumentStatus,
  type ModuleCategory,
  type TeachingDocument,
} from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { documentService } from '@/services/documentService';
import { ConfirmDialog, EmptyState, PageHeader } from '@/components/common/CommonUI';
import { ModuleIcon } from '@/components/common/ModuleIcon';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/input';
import { Badge, Skeleton } from '@/components/ui/badge';

export function DocumentsPage() {
  const uid = useAuthStore((s) => s.firebaseUser?.uid);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [category, setCategory] = useState<ModuleCategory | 'all'>('all');
  const [status, setStatus] = useState<DocumentStatus | 'all'>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<TeachingDocument | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['documents', 'list', uid, category, status, favoritesOnly],
    queryFn: () =>
      documentService.listDocuments({
        ownerId: uid!,
        category,
        status,
        favoritesOnly,
        pageSize: 30,
      }),
    enabled: Boolean(uid),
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
      toast.success('Dokumen berhasil dihapus.');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });

  const items = (data?.items ?? []).filter((d) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      d.title.toLowerCase().includes(q) ||
      d.subject.toLowerCase().includes(q) ||
      d.topic.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <PageHeader
        title="Dokumen Saya"
        description="Kelola seluruh dokumen pembelajaran, arsip, favorit, duplikasi, dan versi dokumen Anda."
        actions={
          <Button asChild>
            <Link to="/generators">
              <Sparkles className="h-4 w-4" />
              Buat Dokumen AI
            </Link>
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <div className="relative">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari judul atau mapel..." className="pl-9" />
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
          <option value="published">Final / Published</option>
          <option value="archived">Diarsipkan</option>
        </Select>
        <Button
          variant={favoritesOnly ? 'default' : 'outline'}
          onClick={() => setFavoritesOnly((v) => !v)}
        >
          <Star className="h-4 w-4" />
          {favoritesOnly ? 'Menampilkan Favorit' : 'Filter Favorit'}
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-6 w-6" />}
          title="Belum ada dokumen yang cocok"
          description="Buat dokumen baru menggunakan 15 generator AI kami atau ubah filter pencarian Anda."
          action={
            <Button asChild>
              <Link to="/generators">Buka Generator Dokumen</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((docItem) => {
            const mod = MODULE_MAP[docItem.moduleType];
            return (
              <Card key={docItem.id} className="hover:border-primary/40 transition-colors">
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <Link to={`/documents/${docItem.id}`} className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary shrink-0">
                      <ModuleIcon name={mod?.icon || 'FileText'} className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground hover:text-primary truncate">
                        {docItem.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {mod?.shortName} • {docItem.subject} • {docItem.gradeLevel} • v{docItem.currentVersion}
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        <Badge variant={docItem.status === 'published' ? 'success' : 'secondary'}>
                          {docItem.status}
                        </Badge>
                        {Object.keys(docItem.exports ?? {}).map((fmt) => (
                          <Badge key={fmt} variant="outline" className="text-[10px] uppercase">
                            {fmt}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </Link>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/documents/${docItem.id}`}>
                        <FileText className="h-3.5 w-3.5" />
                        Buka Editor
                      </Link>
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => toggleFavorite.mutate(docItem)}
                      title="Tandai Favorit"
                    >
                      <Star className={`h-4 w-4 ${docItem.isFavorite ? 'fill-amber-400 text-amber-500' : ''}`} />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => duplicateMutation.mutate(docItem)}
                      title="Duplikasi Dokumen"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeleteTarget(docItem)}
                      title="Hapus Dokumen"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Dokumen?"
        description={`Dokumen "${deleteTarget?.title}" akan dihapus secara permanen dari akun Anda.`}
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
