import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Check,
  Cpu,
  FileCode2,
  FileText,
  Save,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS_ID,
  GENERATOR_MODULES,
  type GeneratorModuleId,
  type ModuleCategory,
  type UserPlan,
  type UserRecord,
  type UserRole,
} from '@edudoc/shared';
import { adminService } from '@/services/adminService';
import {
  ConfirmDialog,
  MetricCard,
  PageContainer,
  PageHeader,
} from '@/components/common/CommonUI';
import { ChartContainer, HorizontalBarChart } from '@/components/common/Charts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormField, Input, Label, SearchInput, Select, Textarea } from '@/components/ui/input';
import { Badge, Skeleton, StatusBadge } from '@/components/ui/badge';
import { SegmentedControl } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';

type AdminTab = 'analytics' | 'users' | 'ai_prompts' | 'catalog' | 'settings' | 'logs';

const RBAC_MATRIX = [
  { capability: 'Akses Dashboard & 15 Generator AI', user: true, admin: true },
  { capability: 'Kelola Dokumen, Bank Soal & Referensi Pribadi', user: true, admin: true },
  { capability: 'Akses Admin Control Panel (/admin)', user: false, admin: true },
  { capability: 'Ubah Role, Status Akun & Kuota User', user: false, admin: true },
  { capability: 'Ubah Konfigurasi Model Gemini & Prompt Dinamis', user: false, admin: true },
  { capability: 'Baca Isi Dokumen Pribadi Guru Lain (Default)', user: false, admin: false },
];

export function AdminPanelPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<AdminTab>('analytics');

  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'user' | 'admin'>('all');
  const [pendingUserAction, setPendingUserAction] = useState<{
    user: UserRecord;
    status?: 'active' | 'suspended';
    role?: UserRole;
    plan?: UserPlan;
    label: string;
  } | null>(null);

  const [aiConfigId, setAiConfigId] = useState('default');
  const [aiModel, setAiModel] = useState('gemini-3.8-flash');
  const [aiFallback, setAiFallback] = useState('gemini-3-flash-preview');
  const [aiTemp, setAiTemp] = useState(0.5);
  const [aiMaxTokens, setAiMaxTokens] = useState(8192);
  const [aiTopP, setAiTopP] = useState(0.92);

  const [promptModule, setPromptModule] = useState<GeneratorModuleId>('modul-ajar');
  const [promptRole, setPromptRole] = useState('');
  const [promptGuidelines, setPromptGuidelines] = useState('');

  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [reqPerMin, setReqPerMin] = useState(12);
  const [reqPerDay, setReqPerDay] = useState(200);
  const [freeQuota, setFreeQuota] = useState(50);
  const [proQuota, setProQuota] = useState(500);
  const [instQuota, setInstQuota] = useState(5000);

  const { data: analytics, isLoading: loadingAnalytics } = useQuery({
    queryKey: ['admin', 'analytics'],
    queryFn: () => adminService.getAnalytics(),
  });

  const { data: configs } = useQuery({
    queryKey: ['admin', 'configs'],
    queryFn: async () => {
      const res = await adminService.getConfigs();
      if (res.systemSettings) {
        setMaintenanceMode(Boolean(res.systemSettings.maintenanceMode));
        setReqPerMin(res.systemSettings.rateLimits?.requestsPerMinute ?? 12);
        setReqPerDay(res.systemSettings.rateLimits?.requestsPerDay ?? 200);
        setFreeQuota(res.systemSettings.defaultQuotas?.free?.monthlyGenerations ?? 50);
        setProQuota(res.systemSettings.defaultQuotas?.pro?.monthlyGenerations ?? 500);
        setInstQuota(res.systemSettings.defaultQuotas?.institution?.monthlyGenerations ?? 5000);
      }
      return res;
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: () =>
      adminService.updateUser({
        targetUid: pendingUserAction!.user.id,
        status: pendingUserAction!.status,
        role: pendingUserAction!.role,
        plan: pendingUserAction!.plan,
        reason: pendingUserAction!.label,
      }),
    onSuccess: () => {
      toast.success('Perubahan akun pengguna disimpan & dicatat di Audit Trail.');
      setPendingUserAction(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'analytics'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Gagal memperbarui pengguna.'),
  });

  const saveAIMutation = useMutation({
    mutationFn: () =>
      adminService.saveAIConfig({
        configId: aiConfigId,
        model: aiModel,
        fallbackModel: aiFallback,
        temperature: Number(aiTemp),
        maxOutputTokens: Number(aiMaxTokens),
        topP: Number(aiTopP),
        isActive: true,
      }),
    onSuccess: () => {
      toast.success(`Konfigurasi AI (${aiConfigId}) berhasil diperbarui!`);
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
  });

  const savePromptMutation = useMutation({
    mutationFn: () =>
      adminService.savePromptTemplate({
        moduleType: promptModule,
        roleInstruction: promptRole,
        pedagogicalGuidelines: promptGuidelines,
        isActive: true,
      }),
    onSuccess: (res) => {
      toast.success(`Prompt template "${promptModule}" v${res.version} aktif!`);
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
  });

  const saveSettingsMutation = useMutation({
    mutationFn: () =>
      adminService.saveSystemSettings({
        maintenanceMode,
        requestsPerMinute: Number(reqPerMin),
        requestsPerDay: Number(reqPerDay),
        freeMonthlyGenerations: Number(freeQuota),
        proMonthlyGenerations: Number(proQuota),
        institutionMonthlyGenerations: Number(instQuota),
      }),
    onSuccess: () => {
      toast.success('Pengaturan sistem, kuota, dan maintenance mode disimpan.');
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
  });

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return (analytics?.users ?? []).filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return u.email.toLowerCase().includes(q) || u.displayName.toLowerCase().includes(q);
    });
  }, [analytics?.users, roleFilter, userSearch]);

  const categoryChartItems = useMemo(
    () =>
      Object.entries(analytics?.docsByCategory ?? {}).map(([cat, count]) => ({
        label: CATEGORY_LABELS_ID[cat as ModuleCategory] || cat,
        value: Number(count) || 0,
        suffix: 'dok',
      })),
    [analytics?.docsByCategory],
  );

  return (
    <PageContainer>
      <PageHeader
        title="Admin Control Panel"
        description="Kelola analitik agregat, pengguna, RBAC, konfigurasi Gemini AI, prompt dinamis, kuota, dan audit trail."
        badge={<Badge variant="default">Role: Admin</Badge>}
      />

      <div className="rounded-xl border border-primary/25 bg-secondary/40 px-4 py-3 text-xs flex items-start sm:items-center gap-2.5">
        <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5 sm:mt-0" />
        <span className="leading-relaxed">
          <strong>Kebijakan Privasi Ketat:</strong> Seluruh metrik bersifat agregat. Admin tidak memiliki akses baca ke isi dokumen pribadi guru. Setiap aksi tercatat di <code>adminAuditLogs</code>.
        </span>
      </div>

      <SegmentedControl
        value={tab}
        onChange={setTab}
        options={[
          { value: 'analytics', label: 'Analytics & AI', icon: <BarChart3 className="h-3.5 w-3.5" /> },
          { value: 'users', label: 'Users & RBAC', icon: <Users className="h-3.5 w-3.5" /> },
          { value: 'ai_prompts', label: 'AI Config & Prompts', icon: <Cpu className="h-3.5 w-3.5" /> },
          { value: 'catalog', label: 'Templates & Refs', icon: <BookOpen className="h-3.5 w-3.5" /> },
          { value: 'settings', label: 'System & Limits', icon: <Settings className="h-3.5 w-3.5" /> },
          { value: 'logs', label: 'Audit & Errors', icon: <Activity className="h-3.5 w-3.5" /> },
        ]}
      />

      {/* TAB 1: ANALYTICS */}
      {tab === 'analytics' && (
        loadingAnalytics ? (
          <Skeleton className="h-56 w-full rounded-xl" />
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <MetricCard
                label="Total Pengguna"
                value={analytics?.overview.totalUsers ?? 0}
                hint={`${analytics?.overview.activeUsers ?? 0} aktif • ${analytics?.overview.suspendedUsers ?? 0} nonaktif`}
                icon={<Users className="h-4 w-4" />}
              />
              <MetricCard
                label="Total Dokumen (Agregat)"
                value={analytics?.overview.totalDocuments ?? 0}
                hint={`${analytics?.overview.totalExports ?? 0} total ekspor`}
                icon={<FileText className="h-4 w-4" />}
                accentClass="bg-indigo-500/12 text-indigo-600 dark:text-indigo-400"
              />
              <MetricCard
                label="Generasi Gemini AI"
                value={analytics?.overview.totalAiGenerations ?? 0}
                hint={`Rata-rata ${((analytics?.overview.avgDurationMs ?? 0) / 1000).toFixed(1)} dtk`}
                icon={<Sparkles className="h-4 w-4" />}
                accentClass="bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
              />
              <MetricCard
                label="Total Token Gemini"
                value={(analytics?.overview.totalTokensUsed ?? 0).toLocaleString('id-ID')}
                hint={`${analytics?.overview.failedGenerations ?? 0} gagal baru-baru ini`}
                icon={<Cpu className="h-4 w-4" />}
                accentClass="bg-amber-500/12 text-amber-600 dark:text-amber-400"
              />
            </div>

            <ChartContainer
              title="Statistik Dokumen per Kategori"
              description="Agregasi lintas platform tanpa mengakses isi dokumen pribadi."
            >
              <HorizontalBarChart items={categoryChartItems} />
            </ChartContainer>
          </div>
        )
      )}

      {/* TAB 2: USERS & RBAC MATRIX */}
      {tab === 'users' && (
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle>Manajemen Pengguna</CardTitle>
                <CardDescription className="text-xs">
                  Aktivasi/deaktivasi akun dan kelola role (Custom Claims Firebase Auth).
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <SearchInput
                  value={userSearch}
                  onChange={setUserSearch}
                  placeholder="Cari nama atau email..."
                  className="w-56"
                />
                <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)} className="w-32 h-10 text-xs">
                  <option value="all">Semua Role</option>
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface/80 border-y border-border text-xs text-muted-foreground">
                  <tr>
                    <th className="p-3.5 text-left font-semibold">Pengguna</th>
                    <th className="p-3.5 text-left font-semibold">Role</th>
                    <th className="p-3.5 text-left font-semibold">Paket</th>
                    <th className="p-3.5 text-left font-semibold">Status</th>
                    <th className="p-3.5 text-right font-semibold">Aksi Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/80">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-muted/30">
                      <td className="p-3.5">
                        <p className="font-medium text-foreground">{u.displayName}</p>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                      </td>
                      <td className="p-3.5">
                        <Badge variant={u.role === 'admin' ? 'default' : 'secondary'} className="uppercase">
                          {u.role}
                        </Badge>
                      </td>
                      <td className="p-3.5 uppercase text-xs font-mono font-medium">{u.plan}</td>
                      <td className="p-3.5">
                        <StatusBadge status={u.status} />
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="inline-flex flex-wrap gap-1.5 justify-end">
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() =>
                              setPendingUserAction({
                                user: u,
                                status: u.status === 'active' ? 'suspended' : 'active',
                                label: u.status === 'active' ? 'Nonaktifkan Akun' : 'Aktifkan Akun',
                              })
                            }
                          >
                            {u.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
                          </Button>
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() =>
                              setPendingUserAction({
                                user: u,
                                role: u.role === 'admin' ? 'user' : 'admin',
                                label: u.role === 'admin' ? 'Ubah ke Role User' : 'Jadikan Admin',
                              })
                            }
                          >
                            {u.role === 'admin' ? 'Cabut Admin' : 'Jadikan Admin'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Matriks Hak Akses (RBAC)</CardTitle>
              <CardDescription className="text-xs">
                Kebijakan otorisasi yang ditegakkan di Frontend Route Guards, Backend Token Verification, dan Firestore Rules.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-surface/80 border-y border-border text-muted-foreground">
                  <tr>
                    <th className="p-3 text-left font-semibold">Kapabilitas</th>
                    <th className="p-3 text-center font-semibold">Role: User</th>
                    <th className="p-3 text-center font-semibold">Role: Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/80">
                  {RBAC_MATRIX.map((row) => (
                    <tr key={row.capability}>
                      <td className="p-3 font-medium text-foreground">{row.capability}</td>
                      <td className="p-3 text-center">
                        {row.user ? (
                          <Check className="h-4 w-4 text-emerald-600 mx-auto" />
                        ) : (
                          <X className="h-4 w-4 text-muted-foreground/60 mx-auto" />
                        )}
                      </td>
                      <td className="p-3 text-center">
                        {row.admin ? (
                          <Check className="h-4 w-4 text-emerald-600 mx-auto" />
                        ) : (
                          <X className="h-4 w-4 text-rose-500 mx-auto" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 3: AI CONFIG & PROMPTS */}
      {tab === 'ai_prompts' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-primary" />
                Konfigurasi Model Gemini
              </CardTitle>
              <CardDescription className="text-xs">Ganti model, fallback, temperature, dan token limit tanpa deploy ulang.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <FormField>
                <Label>Target Konfigurasi</Label>
                <Select value={aiConfigId} onChange={(e) => setAiConfigId(e.target.value)}>
                  <option value="default">Default (Semua Modul)</option>
                  {GENERATOR_MODULES.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </Select>
              </FormField>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField>
                  <Label>Model Utama</Label>
                  <Input value={aiModel} onChange={(e) => setAiModel(e.target.value)} />
                </FormField>
                <FormField>
                  <Label>Model Fallback</Label>
                  <Input value={aiFallback} onChange={(e) => setAiFallback(e.target.value)} />
                </FormField>
                <FormField>
                  <Label>Temperature (0–2)</Label>
                  <Input type="number" step="0.1" min={0} max={2} value={aiTemp} onChange={(e) => setAiTemp(Number(e.target.value))} />
                </FormField>
                <FormField>
                  <Label>Max Output Tokens</Label>
                  <Input type="number" min={512} max={32768} value={aiMaxTokens} onChange={(e) => setAiMaxTokens(Number(e.target.value))} />
                </FormField>
                <FormField className="sm:col-span-2">
                  <Label>Top-P (0.1 – 1.0)</Label>
                  <Input type="number" step="0.02" min={0.1} max={1} value={aiTopP} onChange={(e) => setAiTopP(Number(e.target.value))} />
                </FormField>
              </div>
              <Button variant="ai" onClick={() => saveAIMutation.mutate()} loading={saveAIMutation.isPending}>
                {!saveAIMutation.isPending && <Save className="h-4 w-4" />}
                Simpan Konfigurasi AI
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileCode2 className="h-4 w-4 text-primary" />
                Prompt Template Management
              </CardTitle>
              <CardDescription className="text-xs">Sesuaikan instruksi peran & pedoman pedagogis generator di Firestore.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <FormField>
                <Label>Pilih Modul Generator</Label>
                <Select value={promptModule} onChange={(e) => setPromptModule(e.target.value as GeneratorModuleId)}>
                  {GENERATOR_MODULES.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </Select>
              </FormField>
              <FormField>
                <Label>Role Instruction</Label>
                <Input
                  value={promptRole}
                  onChange={(e) => setPromptRole(e.target.value)}
                  placeholder="Contoh: Pakar Kurikulum Merdeka & Penyusun Modul Ajar..."
                />
              </FormField>
              <FormField>
                <Label>Pedagogical Guidelines</Label>
                <Textarea
                  rows={4}
                  value={promptGuidelines}
                  onChange={(e) => setPromptGuidelines(e.target.value)}
                  placeholder="Tuliskan pedoman struktur dan gaya penyusunan dokumen..."
                />
              </FormField>
              <Button
                variant="ai"
                onClick={() => savePromptMutation.mutate()}
                disabled={!promptRole.trim() || !promptGuidelines.trim()}
                loading={savePromptMutation.isPending}
              >
                {!savePromptMutation.isPending && <Save className="h-4 w-4" />}
                Publikasikan Prompt Dinamis
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 4: CATALOG */}
      {tab === 'catalog' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Public Document Templates ({configs?.documentTemplates.length ?? 0})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {(configs?.documentTemplates ?? []).map((t) => (
                <div key={t.id} className="flex items-center justify-between border border-border rounded-xl p-3">
                  <div>
                    <p className="font-semibold text-foreground">{t.name}</p>
                    <p className="text-muted-foreground">{t.moduleType} • {t.usageCount}x dipakai</p>
                  </div>
                  <Badge variant="outline">{t.educationLevelCode}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Referensi Jenjang & Mata Pelajaran</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex flex-wrap gap-1.5">
                {(configs?.educationLevels ?? []).map((l) => (
                  <Badge key={l.id} variant="secondary">{l.shortName} — {l.name}</Badge>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border">
                {(configs?.subjects ?? []).map((s) => (
                  <Badge key={s.id} variant="outline">{s.name}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 5: SYSTEM SETTINGS */}
      {tab === 'settings' && (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>System Settings, Usage Limits & Maintenance Mode</CardTitle>
            <CardDescription className="text-xs">Pengaturan global platform yang diterapkan pada backend guard.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4">
              <div className="flex items-center gap-3">
                <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-foreground">Maintenance Mode</p>
                  <p className="text-xs text-muted-foreground">Hentikan sementara permintaan generasi AI selama pemeliharaan.</p>
                </div>
              </div>
              <Switch checked={maintenanceMode} onCheckedChange={setMaintenanceMode} aria-label="Toggle Maintenance Mode" />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField>
                <Label>Rate Limit (Requests / Menit)</Label>
                <Input type="number" value={reqPerMin} onChange={(e) => setReqPerMin(Number(e.target.value))} />
              </FormField>
              <FormField>
                <Label>Rate Limit (Requests / Hari)</Label>
                <Input type="number" value={reqPerDay} onChange={(e) => setReqPerDay(Number(e.target.value))} />
              </FormField>
              <FormField>
                <Label>Kuota Bulanan Paket FREE</Label>
                <Input type="number" value={freeQuota} onChange={(e) => setFreeQuota(Number(e.target.value))} />
              </FormField>
              <FormField>
                <Label>Kuota Bulanan Paket PRO</Label>
                <Input type="number" value={proQuota} onChange={(e) => setProQuota(Number(e.target.value))} />
              </FormField>
              <FormField className="sm:col-span-2">
                <Label>Kuota Bulanan Paket INSTITUTION</Label>
                <Input type="number" value={instQuota} onChange={(e) => setInstQuota(Number(e.target.value))} />
              </FormField>
            </div>

            <Button variant="ai" onClick={() => saveSettingsMutation.mutate()} loading={saveSettingsMutation.isPending}>
              {!saveSettingsMutation.isPending && <Save className="h-4 w-4" />}
              Simpan System Settings
            </Button>
          </CardContent>
        </Card>
      )}

      {/* TAB 6: AUDIT & ERROR LOGS */}
      {tab === 'logs' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Admin Audit Trail (Immutable)</CardTitle>
              <CardDescription className="text-xs">Setiap operasi administratif tercatat otomatis di Firestore.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-96 overflow-y-auto text-xs">
              {(analytics?.auditLogs ?? []).map((log) => (
                <div key={log.id} className="rounded-xl border border-border p-3 space-y-0.5">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold text-primary font-mono">{log.action}</span>
                    <span className="text-muted-foreground">{new Date(log.createdAt).toLocaleString('id-ID')}</span>
                  </div>
                  <p className="text-muted-foreground">
                    Admin: {log.adminEmail} • Target: {log.targetType}/{log.targetId}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive" /> Error Logs
              </CardTitle>
              <CardDescription className="text-xs">Log error backend & AI generation.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-96 overflow-y-auto text-xs">
              {(analytics?.errorLogs ?? []).length === 0 ? (
                <p className="text-muted-foreground">Tidak ada error kritis tercatat.</p>
              ) : (
                (analytics?.errorLogs ?? []).map((err) => (
                  <div key={err.id} className="rounded-xl border border-destructive/30 bg-destructive/5 p-3">
                    <p className="font-semibold text-destructive">{err.service} • {err.operation}</p>
                    <p className="text-foreground mt-0.5">{err.message}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingUserAction)}
        onOpenChange={(o) => !o && setPendingUserAction(null)}
        title={`Konfirmasi: ${pendingUserAction?.label}`}
        description={`Tindakan ini akan diterapkan pada akun ${pendingUserAction?.user.email} dan dicatat permanen di Admin Audit Trail.`}
        loading={updateUserMutation.isPending}
        onConfirm={() => updateUserMutation.mutate()}
      />
    </PageContainer>
  );
}
