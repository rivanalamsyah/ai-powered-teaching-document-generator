import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Clock,
  Download,
  FileText,
  FolderKanban,
  Sparkles,
  Star,
  TrendingUp,
} from 'lucide-react';
import {
  CATEGORY_LABELS_ID,
  GENERATOR_MODULES,
  MODULE_MAP,
  type ModuleCategory,
} from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { documentService } from '@/services/documentService';
import { catalogService } from '@/services/catalogService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge, Skeleton } from '@/components/ui/badge';
import { EmptyState } from '@/components/common/CommonUI';
import { ModuleIcon } from '@/components/common/ModuleIcon';

export function DashboardPage() {
  const { firebaseUser, userRecord, userProfile, userSettings } = useAuthStore();
  const uid = firebaseUser?.uid;

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['usageStatistics', uid],
    queryFn: () => catalogService.getUsageStats(uid!),
    enabled: Boolean(uid),
  });

  const { data: recentDocs, isLoading: docsLoading } = useQuery({
    queryKey: ['documents', 'recent', uid],
    queryFn: () => documentService.listDocuments({ ownerId: uid!, pageSize: 6 }),
    enabled: Boolean(uid),
  });

  const { data: templates = [] } = useQuery({
    queryKey: ['templates', uid],
    queryFn: () => catalogService.listTemplates(uid!),
    enabled: Boolean(uid),
  });

  const { data: history = [] } = useQuery({
    queryKey: ['generationHistory', 'recent', uid],
    queryFn: () => catalogService.listGenerationHistory(uid!, 6),
    enabled: Boolean(uid),
  });

  const totalDocs = stats?.allTime?.totalDocuments ?? 0;
  const monthlyDocs = stats?.monthly?.totalDocuments ?? 0;
  const monthlyAiGen = stats?.monthly?.aiGenerationsCount ?? 0;
  const totalExports = stats?.allTime?.exportsCount ?? 0;

  const categoryBreakdown = stats?.allTime?.documentsByCategory ?? {};
  const categoryList: ModuleCategory[] = ['perencanaan', 'bahan_ajar', 'asesmen', 'administrasi'];

  const favoriteIds = new Set(userSettings?.favoriteTemplateIds ?? []);
  const favoriteTemplates = templates.filter((t) => favoriteIds.has(t.id));
  const displayedTemplates = favoriteTemplates.length > 0 ? favoriteTemplates.slice(0, 4) : templates.slice(0, 4);

  const quickGenerators = GENERATOR_MODULES.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 p-6 sm:p-8 text-white shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
              {userProfile?.institutionName || 'Workspace Pendidik EduDoc AI'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold">
              Selamat datang, {userRecord?.displayName || firebaseUser?.displayName || 'Pendidik'}
            </h1>
            <p className="text-sm text-blue-100 max-w-2xl">
              Pilih generator dokumen pembelajaran, unggah referensi kurikulum, atau konsultasikan strategi mengajar dengan Asisten AI.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Button asChild variant="secondary" className="bg-white text-blue-700 hover:bg-blue-50">
              <Link to="/generators">
                <Sparkles className="h-4 w-4" />
                Buat Dokumen Baru
              </Link>
            </Button>
            <Button asChild variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20">
              <Link to="/assistant">Tanya Asisten AI</Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Dokumen Dibuat', value: totalDocs, icon: FileText, hint: 'Semua waktu' },
          { label: 'Dokumen Bulan Ini', value: monthlyDocs, icon: TrendingUp, hint: 'Periode berjalan' },
          { label: 'Generasi AI Bulan Ini', value: monthlyAiGen, icon: Sparkles, hint: 'Kuota bulanan' },
          { label: 'Total Ekspor File', value: totalExports, icon: Download, hint: 'DOCX, PDF, XLSX, PPTX' },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                {statsLoading ? (
                  <Skeleton className="h-8 w-16 mt-2" />
                ) : (
                  <p className="mt-2 text-2xl font-bold text-foreground">{stat.value}</p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">{stat.hint}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Document Generation */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Buat Dokumen Cepat</h2>
            <p className="text-xs text-muted-foreground">Akses langsung generator perangkat ajar yang paling sering digunakan</p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link to="/generators">
              Lihat Semua 15 Generator <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {quickGenerators.map((mod) => (
            <Link key={mod.id} to={mod.route} className="group">
              <Card className="h-full hover:border-primary/50 hover:shadow-sm transition-all">
                <CardContent className="p-4 flex items-start gap-3.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <ModuleIcon name={mod.icon} className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                      {mod.name}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{mod.description}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Main 2-Column Grid: Recent Documents + Category Stats & History */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Documents */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Dokumen Terbaru</CardTitle>
              <CardDescription>Lanjutkan penyuntingan atau ekspor dokumen terakhir Anda</CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/documents">Kelola Semua</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {docsLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : !recentDocs || recentDocs.items.length === 0 ? (
              <EmptyState
                icon={<FolderKanban className="h-6 w-6" />}
                title="Belum ada dokumen tersimpan"
                description="Mulai buat Modul Ajar, RPP, LKPD, atau Asesmen pertama Anda dengan bantuan Gemini AI."
                action={
                  <Button asChild size="sm">
                    <Link to="/generators">Mulai Buat Dokumen</Link>
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-border">
                {recentDocs.items.map((docItem) => {
                  const mod = MODULE_MAP[docItem.moduleType];
                  return (
                    <Link
                      key={docItem.id}
                      to={`/documents/${docItem.id}`}
                      className="flex items-center justify-between gap-3 py-3 hover:bg-muted/40 -mx-2 px-2 rounded-lg transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-primary shrink-0">
                          <ModuleIcon name={mod?.icon || 'FileText'} className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{docItem.title}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            {mod?.shortName} • {docItem.subject} ({docItem.gradeLevel})
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant={docItem.status === 'published' ? 'success' : 'secondary'}>
                          {docItem.status}
                        </Badge>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Column: Category Breakdown + Recent AI History */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Dokumen per Kategori</CardTitle>
              <CardDescription>Distribusi dokumen pembelajaran Anda</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {categoryList.map((cat) => {
                const count = categoryBreakdown[cat] ?? 0;
                const pct = totalDocs > 0 ? Math.round((count / totalDocs) * 100) : 0;
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-foreground">{CATEGORY_LABELS_ID[cat]}</span>
                      <span className="text-muted-foreground">{count} dok</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-sm">Riwayat Aktivitas AI</CardTitle>
              <Link to="/history" className="text-xs text-primary hover:underline">
                Lihat semua
              </Link>
            </CardHeader>
            <CardContent>
              {history.length === 0 ? (
                <p className="text-xs text-muted-foreground">Belum ada riwayat generasi AI.</p>
              ) : (
                <div className="space-y-2.5">
                  {history.slice(0, 4).map((h) => (
                    <div key={h.id} className="flex items-start gap-2.5 text-xs">
                      <Clock className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-foreground truncate">{h.title}</p>
                        <p className="text-muted-foreground">
                          {h.status === 'success' ? 'Berhasil' : 'Gagal'} • {Math.round(h.durationMs / 1000)}d
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Favorite / Featured Templates */}
      {displayedTemplates.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Star className="h-4 w-4 text-amber-500" />
              {favoriteTemplates.length > 0 ? 'Template Favorit Anda' : 'Template Rekomendasi'}
            </h2>
            <Link to="/templates" className="text-xs text-primary hover:underline">
              Jelajahi Perpustakaan Template
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {displayedTemplates.map((tpl) => (
              <Card key={tpl.id} className="flex flex-col justify-between">
                <CardHeader className="pb-2">
                  <Badge variant="secondary" className="w-fit mb-1">
                    {MODULE_MAP[tpl.moduleType]?.shortName || tpl.moduleType}
                  </Badge>
                  <CardTitle className="text-sm">{tpl.name}</CardTitle>
                  <CardDescription className="text-xs line-clamp-2">{tpl.description}</CardDescription>
                </CardHeader>
                <CardContent className="pt-2">
                  <Button asChild size="sm" variant="outline" className="w-full">
                    <Link to={`/generators/${tpl.moduleType}?templateId=${tpl.id}`}>Gunakan Template</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
