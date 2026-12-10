import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, History } from 'lucide-react';
import { MODULE_MAP } from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { catalogService } from '@/services/catalogService';
import { EmptyState, PageHeader } from '@/components/common/CommonUI';
import { Card, CardContent } from '@/components/ui/card';
import { Badge, Skeleton } from '@/components/ui/badge';

export function HistoryPage() {
  const uid = useAuthStore((s) => s.firebaseUser?.uid);

  const { data: history = [], isLoading } = useQuery({
    queryKey: ['generationHistory', uid],
    queryFn: () => catalogService.listGenerationHistory(uid!, 50),
    enabled: Boolean(uid),
  });

  return (
    <div>
      <PageHeader
        title="Riwayat Generasi AI"
        description="Log lengkap seluruh proses pembuatan dokumen AI, model Gemini yang digunakan, penggunaan token, dan durasi."
      />

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : history.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" />}
          title="Belum ada riwayat generasi"
          description="Riwayat akan tercatat otomatis setiap kali Anda menghasilkan dokumen menggunakan Gemini AI."
        />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
                <tr>
                  <th className="text-left p-3.5 font-medium">Dokumen / Modul</th>
                  <th className="text-left p-3.5 font-medium">Model AI</th>
                  <th className="text-left p-3.5 font-medium">Token</th>
                  <th className="text-left p-3.5 font-medium">Durasi</th>
                  <th className="text-left p-3.5 font-medium">Status</th>
                  <th className="text-right p-3.5 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {history.map((item) => (
                  <tr key={item.id} className="hover:bg-muted/30">
                    <td className="p-3.5">
                      <p className="font-medium text-foreground">{item.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {MODULE_MAP[item.moduleType]?.shortName || item.moduleType} •{' '}
                        {new Date(item.createdAt).toLocaleString('id-ID')}
                      </p>
                    </td>
                    <td className="p-3.5 text-xs text-muted-foreground">{item.modelUsed}</td>
                    <td className="p-3.5 text-xs text-muted-foreground">
                      {(item.inputTokens + item.outputTokens).toLocaleString('id-ID')}
                    </td>
                    <td className="p-3.5 text-xs text-muted-foreground">
                      {(item.durationMs / 1000).toFixed(1)} dtk
                    </td>
                    <td className="p-3.5">
                      <Badge variant={item.status === 'success' ? 'success' : 'destructive'}>
                        {item.status === 'success' ? 'Berhasil' : 'Gagal'}
                      </Badge>
                    </td>
                    <td className="p-3.5 text-right">
                      {item.documentId ? (
                        <Link
                          to={`/documents/${item.documentId}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          Buka <ExternalLink className="h-3 w-3" />
                        </Link>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
