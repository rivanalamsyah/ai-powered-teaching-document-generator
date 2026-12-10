import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Clock, Cpu, ExternalLink, History, Sparkles } from 'lucide-react';
import { MODULE_MAP } from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { catalogService } from '@/services/catalogService';
import { EmptyState, MetricCard, PageContainer, PageHeader } from '@/components/common/CommonUI';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton, StatusBadge } from '@/components/ui/badge';

export function HistoryPage() {
  const uid = useAuthStore((s) => s.firebaseUser?.uid);

  const { data: history = [], isLoading } = useQuery({
    queryKey: ['generationHistory', uid],
    queryFn: () => catalogService.listGenerationHistory(uid!, 50),
    enabled: Boolean(uid),
  });

  const totalTokens = history.reduce((sum, h) => sum + (h.inputTokens || 0) + (h.outputTokens || 0), 0);
  const avgSec =
    history.length > 0
      ? (history.reduce((sum, h) => sum + (h.durationMs || 0), 0) / history.length / 1000).toFixed(1)
      : '0';

  return (
    <PageContainer>
      <PageHeader
        title="Riwayat Generasi AI"
        description="Log lengkap seluruh proses pembuatan dokumen AI, model Gemini yang digunakan, penggunaan token, dan durasi."
      />

      {history.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          <MetricCard label="Total Proses AI" value={history.length} hint="50 riwayat terakhir" icon={<Sparkles className="h-4 w-4" />} />
          <MetricCard
            label="Total Token Dipakai"
            value={totalTokens.toLocaleString('id-ID')}
            hint="Input + Output tokens"
            icon={<Cpu className="h-4 w-4" />}
            accentClass="bg-indigo-500/12 text-indigo-600 dark:text-indigo-400"
          />
          <MetricCard
            label="Rata-rata Durasi"
            value={`${avgSec} dtk`}
            hint="Waktu respons Gemini AI"
            icon={<Clock className="h-4 w-4" />}
            accentClass="bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
          />
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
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
              <thead className="border-b border-border bg-surface/80 text-xs text-muted-foreground">
                <tr>
                  <th className="text-left p-3.5 font-semibold">Dokumen / Modul</th>
                  <th className="text-left p-3.5 font-semibold">Model AI</th>
                  <th className="text-left p-3.5 font-semibold">Token</th>
                  <th className="text-left p-3.5 font-semibold">Durasi</th>
                  <th className="text-left p-3.5 font-semibold">Status</th>
                  <th className="text-right p-3.5 font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/80">
                {history.map((item) => (
                  <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                    <td className="p-3.5">
                      <p className="font-medium text-foreground">{item.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {MODULE_MAP[item.moduleType]?.shortName || item.moduleType} •{' '}
                        {new Date(item.createdAt).toLocaleString('id-ID')}
                      </p>
                    </td>
                    <td className="p-3.5 text-xs font-mono text-muted-foreground">{item.modelUsed}</td>
                    <td className="p-3.5 text-xs font-mono text-muted-foreground tabular-nums">
                      {(item.inputTokens + item.outputTokens).toLocaleString('id-ID')}
                    </td>
                    <td className="p-3.5 text-xs font-mono text-muted-foreground tabular-nums">
                      {(item.durationMs / 1000).toFixed(1)} dtk
                    </td>
                    <td className="p-3.5">
                      <StatusBadge status={item.status === 'success' ? 'completed' : 'failed'} />
                    </td>
                    <td className="p-3.5 text-right">
                      {item.documentId ? (
                        <Link
                          to={`/documents/${item.documentId}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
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
    </PageContainer>
  );
}
