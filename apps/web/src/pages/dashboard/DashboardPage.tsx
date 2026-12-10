import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Circle,
  Clock,
  Download,
  FileText,
  FolderKanban,
  Plus,
  Sparkles,
  Star,
  TrendingUp,
} from 'lucide-react';
import {
  CATEGORY_LABELS_ID,
  GENERATOR_MODULES,
  MODULE_MAP,
  type GeneratorModuleId,
  type ModuleCategory,
} from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { documentService } from '@/services/documentService';
import { catalogService } from '@/services/catalogService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge, Skeleton, StatusBadge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { EmptyState, MetricCard, PageContainer, SectionHeader } from '@/components/common/CommonUI';
import { ChartContainer, HorizontalBarChart } from '@/components/common/Charts';
import { ModuleIcon } from '@/components/common/ModuleIcon';

const QUICK_AI_MODULES: Array<{ id: GeneratorModuleId; label: string }> = [
  { id: 'modul-ajar', label: 'Modul Ajar' },
  { id: 'rpp', label: 'RPP' },
  { id: 'lkpd', label: 'LKPD' },
  { id: 'teaching-materials', label: 'Bahan Ajar' },
  { id: 'assessment', label: 'Asesmen' },
  { id: 'rubric', label: 'Rubrik' },
];

function getTimeGreeting(): string {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export function DashboardPage() {
  const navigate = useNavigate();
  const { firebaseUser, userRecord, userProfile, userSettings } = useAuthStore();
  const uid = firebaseUser?.uid;

  const [quickTopic, setQuickTopic] = useState('');
  const [quickModule, setQuickModule] = useState<GeneratorModuleId>('modul-ajar');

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
    queryFn: () => catalogService.listGenerationHistory(uid!, 5),
    enabled: Boolean(uid),
  });

  const totalDocs = stats?.allTime?.totalDocuments ?? recentDocs?.items.length ?? 0;
  const monthlyDocs = stats?.monthly?.totalDocuments ?? 0;
  const monthlyAiGen = stats?.monthly?.aiGenerationsCount ?? 0;
  const totalExports = stats?.allTime?.exportsCount ?? 0;

  const categoryBreakdown = stats?.allTime?.documentsByCategory ?? {};
  const categoryItems = useMemo(() => {
    const cats: ModuleCategory[] = ['perencanaan', 'bahan_ajar', 'asesmen', 'administrasi'];
    const colors: Record<ModuleCategory, string> = {
      perencanaan: 'bg-blue-600',
      bahan_ajar: 'bg-indigo-500',
      asesmen: 'bg-emerald-500',
      administrasi: 'bg-amber-500',
      asisten_ai: 'bg-sky-500',
      manajemen: 'bg-slate-500',
    };
    return cats.map((cat) => ({
      label: CATEGORY_LABELS_ID[cat],
      value: categoryBreakdown[cat] ?? 0,
      suffix: 'dok',
      colorClass: colors[cat],
    }));
  }, [categoryBreakdown]);

  const favoriteIds = new Set(userSettings?.favoriteTemplateIds ?? []);
  const favoriteTemplates = templates.filter((t) => favoriteIds.has(t.id));
  const displayedTemplates = favoriteTemplates.length > 0 ? favoriteTemplates.slice(0, 4) : templates.slice(0, 4);

  const quickGenerators = GENERATOR_MODULES.slice(0, 6);
  const displayName = userRecord?.displayName || firebaseUser?.displayName || 'Pendidik';
  const todayFormatted = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const onboardingSteps = [
    {
      label: 'Lengkapi identitas satuan pendidikan',
      done: Boolean(userProfile?.institutionName?.trim()),
      to: '/settings',
    },
    {
      label: 'Buat dokumen pembelajaran AI pertama',
      done: totalDocs > 0,
      to: '/generators/modul-ajar',
    },
    {
      label: 'Coba Asisten AI Mengajar',
      done: history.length > 0,
      to: '/assistant',
    },
  ];
  const showOnboarding = onboardingSteps.some((s) => !s.done);

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = quickTopic.trim() ? `?topic=${encodeURIComponent(quickTopic.trim())}` : '';
    navigate(`/generators/${quickModule}${qs}`);
  };

  return (
    <PageContainer>
      {/* Top Personalized Header */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-end justify-between"
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>{todayFormatted}</span>
            {userProfile?.institutionName && (
              <>
                <span>•</span>
                <span className="font-medium text-foreground">{userProfile.institutionName}</span>
              </>
            )}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            {getTimeGreeting()}, {displayName}
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Susun perangkat ajar terstruktur, kelola dokumen, dan ekspor siap pakai ke DOCX, PDF, XLSX, atau PPTX.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button asChild variant="outline">
            <Link to="/assistant">
              <Bot className="h-4 w-4 text-primary" />
              Asisten AI
            </Link>
          </Button>
          <Button asChild variant="ai">
            <Link to="/generators">
              <Plus className="h-4 w-4" />
              Buat Dokumen Baru
            </Link>
          </Button>
        </div>
      </motion.section>

      {/* Prominent AI Quick Creation Panel */}
      <Card className="relative overflow-hidden border-primary/25 bg-gradient-to-br from-card via-card to-secondary/50 shadow-sm">
        <CardContent className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-sm sm:text-base font-semibold text-foreground">
                Mulai Cepat dengan EduDoc AI
              </h2>
              <p className="text-xs text-muted-foreground">
                Masukkan topik pembelajaran dan pilih jenis dokumen untuk langsung mengisi generator.
              </p>
            </div>
          </div>

          <form onSubmit={handleQuickCreate} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <Input
                value={quickTopic}
                onChange={(e) => setQuickTopic(e.target.value)}
                placeholder="Contoh: Ekosistem & Rantai Makanan Kelas 5 SD, atau Fungsi Kuadrat Fase E..."
                className="flex-1 h-11 bg-card"
                aria-label="Topik pembelajaran cepat"
              />
              <Button type="submit" variant="ai" size="lg" className="shrink-0">
                <Sparkles className="h-4 w-4" />
                Buka Generator
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-muted-foreground mr-1">Jenis dokumen:</span>
              {QUICK_AI_MODULES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setQuickModule(m.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors cursor-pointer ${quickModule === m.id
                      ? 'border-primary bg-primary text-primary-foreground shadow-2xs'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted/60'
                    }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 4 Compact Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Total Dokumen"
          value={totalDocs}
          hint="Seluruh perangkat ajar tersimpan"
          tooltip="Jumlah kumulatif dokumen milik Anda di Firestore"
          loading={statsLoading}
          icon={<FileText className="h-4 w-4" />}
        />
        <MetricCard
          label="Dokumen Bulan Ini"
          value={monthlyDocs}
          hint="Periode bulan berjalan"
          tooltip="Dokumen baru yang dibuat sepanjang bulan ini"
          loading={statsLoading}
          icon={<TrendingUp className="h-4 w-4" />}
          accentClass="bg-indigo-500/12 text-indigo-600 dark:text-indigo-400"
        />
        <MetricCard
          label="Generasi AI Bulan Ini"
          value={monthlyAiGen}
          hint="Penggunaan Gemini AI aktual"
          tooltip="Total permintaan generasi AI berhasil bulan ini"
          loading={statsLoading}
          icon={<Sparkles className="h-4 w-4" />}
          accentClass="bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
        />
        <MetricCard
          label="Total Ekspor File"
          value={totalExports}
          hint="DOCX, PDF, XLSX, PPTX"
          tooltip="Jumlah file siap pakai yang berhasil dirender"
          loading={statsLoading}
          icon={<Download className="h-4 w-4" />}
          accentClass="bg-amber-500/12 text-amber-600 dark:text-amber-400"
        />
      </div>

      {/* Main 12-Column Workspace Grid */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left 8 Columns: Quick Actions + Recent Documents */}
        <div className="lg:col-span-8 space-y-6">
          {/* Quick Actions 6-Card Grid */}
          <section className="space-y-3.5">
            <SectionHeader
              title="Generator Populer"
              description="Akses langsung 6 generator perangkat ajar paling sering digunakan"
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link to="/generators">
                    Semua 15 Generator <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              }
            />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {quickGenerators.map((mod) => (
                <Link key={mod.id} to={mod.route} className="group focus-visible:outline-none">
                  <Card interactive className="h-full">
                    <CardContent className="p-4 flex flex-col justify-between h-full gap-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-primary shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                          <ModuleIcon name={mod.icon} className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                            {mod.shortName}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2 leading-relaxed">
                            {mod.description}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-border/60">
                        <span className="text-[10px] font-mono uppercase text-muted-foreground">
                          {mod.supportedExports.slice(0, 3).join(' · ')}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>

          {/* Recent Documents */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <div>
                <CardTitle>Dokumen Terbaru</CardTitle>
                <CardDescription className="text-xs">
                  Lanjutkan penyuntingan atau ekspor dokumen pembelajaran terakhir Anda
                </CardDescription>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link to="/documents">Lihat Semua</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {docsLoading ? (
                <div className="space-y-2.5">
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-14 w-full" />
                </div>
              ) : !recentDocs || recentDocs.items.length === 0 ? (
                <EmptyState
                  icon={<FolderKanban className="h-5 w-5" />}
                  title="Belum ada dokumen tersimpan"
                  description="Mulai buat Modul Ajar, RPP, LKPD, atau Asesmen pertama Anda dengan bantuan Gemini AI."
                  action={
                    <Button asChild variant="ai" size="sm">
                      <Link to="/generators">Mulai Buat Dokumen</Link>
                    </Button>
                  }
                />
              ) : (
                <div className="divide-y divide-border/80">
                  {recentDocs.items.map((docItem) => {
                    const mod = MODULE_MAP[docItem.moduleType];
                    return (
                      <Link
                        key={docItem.id}
                        to={`/documents/${docItem.id}`}
                        className="flex items-center justify-between gap-3 py-3 hover:bg-muted/40 -mx-2 px-2 rounded-xl transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-primary shrink-0">
                            <ModuleIcon name={mod?.icon || 'FileText'} className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-foreground truncate">{docItem.title}</p>
                            <p className="text-xs text-muted-foreground truncate mt-0.5">
                              {mod?.shortName} • {docItem.subject} ({docItem.gradeLevel}) •{' '}
                              {new Date(docItem.updatedAt).toLocaleDateString('id-ID', {
                                day: '2-digit',
                                month: 'short',
                              })}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <StatusBadge status={docItem.status} />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right 4 Columns: Onboarding + Category Distribution + Activity */}
        <div className="lg:col-span-4 space-y-6">
          {showOnboarding && (
            <Card className="border-primary/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Langkah Awal Workspace</CardTitle>
                <CardDescription className="text-xs">
                  Selesaikan 3 langkah singkat untuk hasil dokumen AI paling relevan.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {onboardingSteps.map((step) => (
                  <Link
                    key={step.label}
                    to={step.to}
                    className="flex items-center gap-2.5 rounded-lg border border-border/80 bg-surface/50 px-3 py-2 text-xs hover:bg-muted/60 transition-colors"
                  >
                    {step.done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
                    )}
                    <span className={step.done ? 'line-through text-muted-foreground' : 'font-medium text-foreground'}>
                      {step.label}
                    </span>
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}

          <ChartContainer
            title="Distribusi Kategori"
            description="Jumlah dokumen per kategori pembelajaran"
          >
            <HorizontalBarChart items={categoryItems} />
          </ChartContainer>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-sm">Aktivitas AI Terbaru</CardTitle>
              <Link to="/history" className="text-xs font-medium text-primary hover:underline">
                Semua
              </Link>
            </CardHeader>
            <CardContent>
              {history.length === 0 ? (
                <p className="text-xs text-muted-foreground py-2">Belum ada riwayat generasi AI.</p>
              ) : (
                <div className="space-y-3">
                  {history.slice(0, 4).map((h) => (
                    <div key={h.id} className="flex items-start gap-2.5 text-xs">
                      <span className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-lg bg-muted text-muted-foreground shrink-0">
                        <Clock className="h-3 w-3" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-foreground truncate">{h.title}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {h.status === 'success' ? 'Berhasil' : 'Gagal'} • {Math.round(h.durationMs / 1000)} dtk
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

      {/* Favorite / Recommended Templates */}
      {displayedTemplates.length > 0 && (
        <section className="space-y-3.5">
          <SectionHeader
            title={favoriteTemplates.length > 0 ? 'Template Favorit Anda' : 'Template Rekomendasi'}
            description="Gunakan struktur siap pakai untuk mempercepat pembuatan perangkat ajar"
            action={
              <Button asChild variant="ghost" size="sm">
                <Link to="/templates">
                  Perpustakaan Template <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            }
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {displayedTemplates.map((tpl) => (
              <Card key={tpl.id} interactive className="flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <Badge variant="secondary">
                      {MODULE_MAP[tpl.moduleType]?.shortName || tpl.moduleType}
                    </Badge>
                    {favoriteIds.has(tpl.id) && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />}
                  </div>
                  <CardTitle className="text-sm">{tpl.name}</CardTitle>
                  <CardDescription className="text-xs line-clamp-2">{tpl.description}</CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <Button asChild size="sm" variant="outline" className="w-full">
                    <Link to={`/generators/${tpl.moduleType}?templateId=${tpl.id}`}>Gunakan Template</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}
    </PageContainer>
  );
}
