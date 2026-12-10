import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { FileSearch, Loader2, Sparkles, Trash2, Upload } from 'lucide-react';
import type { UploadedReference } from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { catalogService } from '@/services/catalogService';
import { ConfirmDialog, EmptyState, PageHeader } from '@/components/common/CommonUI';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge, Skeleton } from '@/components/ui/badge';

export function ReferencesPage() {
  const uid = useAuthStore((s) => s.firebaseUser?.uid);
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<UploadedReference | null>(null);

  const { data: references = [], isLoading } = useQuery({
    queryKey: ['references', uid],
    queryFn: () => catalogService.listReferences(uid!),
    enabled: Boolean(uid),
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
      await catalogService.uploadAndProcessReference(uid, file);
      toast.success(`"${file.name}" berhasil diekstrak dan diringkas oleh AI!`);
      queryClient.invalidateQueries({ queryKey: ['references', uid] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengunggah dokumen referensi.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div>
      <PageHeader
        title="AI Reference Document Reader"
        description="Unggah dokumen kurikulum, silabus, atau buku ajar (PDF, DOCX, TXT/MD maks 10MB) agar diekstrak dan dijadikan konteks AI."
        actions={
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md"
              className="hidden"
              onChange={handleFileChange}
            />
            <Button onClick={() => fileInputRef.current?.click()} disabled={uploading}>
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {uploading ? 'Mengekstrak dengan AI...' : 'Unggah Dokumen Referensi'}
            </Button>
          </>
        }
      />

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : references.length === 0 ? (
        <EmptyState
          icon={<FileSearch className="h-6 w-6" />}
          title="Belum ada dokumen referensi"
          description="Unggah CP Kurikulum Merdeka, silabus, atau bab buku ajar Anda. AI akan meringkas dan mengekstrak topik kuncinya secara otomatis."
          action={
            <Button onClick={() => fileInputRef.current?.click()} disabled={uploading}>
              <Upload className="h-4 w-4" />
              Unggah File Pertama
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {references.map((item) => (
            <Card key={item.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="truncate">{item.fileName}</CardTitle>
                    <CardDescription>
                      {(item.sizeBytes / 1024).toFixed(1)} KB • {item.pageCount || 1} halaman
                    </CardDescription>
                  </div>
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
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground leading-relaxed">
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

                <div className="flex items-center justify-between pt-2 border-t border-border">
                  {item.status === 'ready' ? (
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/generators/modul-ajar?referenceId=${item.id}`}>
                        <Sparkles className="h-3.5 w-3.5" />
                        Jadikan Sumber Modul Ajar
                      </Link>
                    </Button>
                  ) : (
                    <span />
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => setDeleteTarget(item)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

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
