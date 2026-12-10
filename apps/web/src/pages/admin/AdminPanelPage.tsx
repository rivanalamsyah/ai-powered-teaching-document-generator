import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Cpu,
  FileCode2,
  Loader2,
  Save,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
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
import { ConfirmDialog, PageHeader } from '@/components/common/CommonUI';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Badge, Skeleton } from '@/components/ui/badge';

type AdminTab = 'analytics' | 'users' | 'ai_prompts' | 'catalog' | 'settings' | 'logs';

export function AdminPanelPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<AdminTab>('analytics');

  // User search & confirm modal
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'user' | 'admin'>('all');
  const [pendingUserAction, setPendingUserAction] = useState<{
    user: UserRecord;
    status?: 'active' | 'suspended';
    role?: UserRole;
    plan?: UserPlan;
    label: string;
  } | null>(null);

  // AI Config state
  const [aiConfigId, setAiConfigId] = useState('default');
  const [aiModel, setAiModel] = useState('gemini-2.5-flash');
  const [aiFallback, setAiFallback] = useState('gemini-2.0-flash');
  const [aiTemp, setAiTemp] = useState(0.5);
  const [aiMaxTokens, setAiMaxTokens] = useState(8192);
  const [aiTopP, setAiTopP] = useState(0.92);

  // Prompt template state
  const [promptModule, setPromptModule] = useState<GeneratorModuleId>('modul-ajar');
  const [promptRole, setPromptRole] = useState('');
  const [promptGuidelines, setPromptGuidelines] = useState('');

  // System settings state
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
      toast.success(`Prompt template "${promptModule}" v${res.version} aktif tanpa ubah source code!`);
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="EduDoc AI — Admin Control Panel"
        description="Kelola analitik platform, pengguna, RBAC, konfigurasi Gemini AI, prompt dinamis, template, kuota, dan audit trail. Admin tidak memiliki akses baca ke dokumen pribadi pengguna."
      />

      {/* Privacy Policy Reminder */}
      <div className="rounded-xl border border-blue-500/30 bg-secondary/40 px-4 py-3 text-xs flex items-center gap-2.5">
        <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
        <span>
          <strong>Kebijakan Privasi Ketat:</strong> Seluruh statistik berasal dari data agregat. Admin tidak dapat membaca isi dokumen pribadi, referensi, atau percakapan pribadi pengguna. Setiap aksi admin dicatat permanen pada <code>adminAuditLogs</code>.
        </span>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { id: 'analytics', label: 'Analytics & Gemini', icon: BarChart3 },
          { id: 'users', label: 'Users & RBAC', icon: Users },
          { id: 'ai_prompts', label: 'AI Config & Prompts', icon: Cpu },
          { id: 'catalog', label: 'Templates & Edu Refs', icon: BookOpen },
          { id: 'settings', label: 'System & Limits', icon: Settings },
          { id: 'logs', label: 'Audit & Error Logs', icon: Activity },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <Button
              key={t.id}
              size="sm"
              variant={tab === t.id ? 'default' : 'outline'}
              onClick={() => setTab(t.id as AdminTab)}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </Button>
          );
        })}
      </div>

      {/* TAB 1: ANALYTICS & GEMINI MONITORING */}
      {tab === 'analytics' && (
        loadingAnalytics ? (
          <Skeleton className="h-56 w-full" />
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Total Pengguna', value: analytics?.overview.totalUsers ?? 0, sub: `${analytics?.overview.activeUsers ?? 0} aktif • ${analytics?.overview.suspendedUsers ?? 0} nonaktif` },
                { label: 'Total Dokumen (Agregat)', value: analytics?.overview.totalDocuments ?? 0, sub: `${analytics?.overview.totalExports ?? 0} total ekspor` },
                { label: 'Generasi Gemini AI', value: analytics?.overview.totalAiGenerations ?? 0, sub: `Rata-rata ${((analytics?.overview.avgDurationMs ?? 0) / 1000).toFixed(1)} dtk` },
                { label: 'Total Token Gemini', value: (analytics?.overview.totalTokensUsed ?? 0).toLocaleString('id-ID'), sub: `${analytics?.overview.failedGenerations ?? 0} gagal baru-baru ini` },
              ].map((s) => (
                <Card key={s.label}>
                  <CardContent className="p-5">
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                    <p className="text-2xl font-bold mt-1">{s.value}</p>
                    <p className="text-xs text-muted-foreground mt-1">{s.sub}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Statistik Dokumen per Kategori</CardTitle>
                <CardDescription>Agregasi lintas platform tanpa mengakses isi dokumen pribadi.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Object.entries(analytics?.docsByCategory ?? {}).map(([cat, count]) => (
                  <div key={cat} className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground">
                      {CATEGORY_LABELS_ID[cat as ModuleCategory] || cat}
                    </p>
                    <p className="text-xl font-bold mt-1">{count}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )
      )}

      {/* TAB 2: USER & ROLE MANAGEMENT */}
      {tab === 'users' && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle>Manajemen Pengguna & RBAC</CardTitle>
              <CardDescription>Aktivasi/deaktivasi akun, kelola role (Custom Claims), dan paket kuota.</CardDescription>
            </div>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Cari nama/email..." className="pl-9 h-9 text-xs" />
              </div>
              <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)} className="w-32 h-9 text-xs">
                <option value="all">Semua Role</option>
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 border-y border-border text-xs text-muted-foreground">
                <tr>
                  <th className="p-3 text-left">Pengguna</th>
                  <th className="p-3 text-left">Role</th>
                  <th className="p-3 text-left">Paket</th>
                  <th className="p-3 text-left">Status</th>
                  <th className="p-3 text-right">Aksi Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="p-3">
                      <p className="font-medium text-foreground">{u.displayName}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </td>
                    <td className="p-3">
                      <Badge variant={u.role === 'admin' ? 'default' : 'secondary'} className="uppercase">
                        {u.role}
                      </Badge>
                    </td>
                    <td className="p-3 uppercase text-xs font-medium">{u.plan}</td>
                    <td className="p-3">
                      <Badge variant={u.status === 'active' ? 'success' : 'destructive'}>{u.status}</Badge>
                    </td>
                    <td className="p-3 text-right">
                      <div className="inline-flex flex-wrap gap-1.5 justify-end">
                        <Button
                          size="sm"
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
                          size="sm"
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
      )}

      {/* TAB 3: AI CONFIGURATION & DYNAMIC PROMPT TEMPLATES */}
      {tab === 'ai_prompts' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Cpu className="h-4 w-4 text-primary" /> Konfigurasi Model Gemini</CardTitle>
              <CardDescription>Ganti model, fallback, temperature, dan token limit tanpa deploy ulang.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">Target Konfigurasi</Label>
                <Select value={aiConfigId} onChange={(e) => setAiConfigId(e.target.value)}>
                  <option value="default">Default (Semua Modul)</option>
                  {GENERATOR_MODULES.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </Select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs">Model Utama</Label>
                  <Input value={aiModel} onChange={(e) => setAiModel(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Model Fallback</Label>
                  <Input value={aiFallback} onChange={(e) => setAiFallback(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Temperature (0–2)</Label>
                  <Input type="number" step="0.1" min={0} max={2} value={aiTemp} onChange={(e) => setAiTemp(Number(e.target.value))} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Max Output Tokens</Label>
                  <Input type="number" min={512} max={32768} value={aiMaxTokens} onChange={(e) => setAiMaxTokens(Number(e.target.value))} />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs">Top-P (0.1 – 1.0)</Label>
                  <Input type="number" step="0.02" min={0.1} max={1} value={aiTopP} onChange={(e) => setAiTopP(Number(e.target.value))} />
                </div>
              </div>
              <Button onClick={() => saveAIMutation.mutate()} disabled={saveAIMutation.isPending}>
                {saveAIMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Simpan Konfigurasi AI
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><FileCode2 className="h-4 w-4 text-primary" /> Prompt Template Management</CardTitle>
              <CardDescription>Sesuaikan instruksi peran & pedoman pedagogis generator secara dinamis di Firestore.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">Pilih Modul Generator</Label>
                <Select value={promptModule} onChange={(e) => setPromptModule(e.target.value as GeneratorModuleId)}>
                  {GENERATOR_MODULES.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Role Instruction</Label>
                <Input
                  value={promptRole}
                  onChange={(e) => setPromptRole(e.target.value)}
                  placeholder="Contoh: Pakar Kurikulum Merdeka & Penyusun Modul Ajar..."
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Pedagogical Guidelines</Label>
                <Textarea
                  rows={4}
                  value={promptGuidelines}
                  onChange={(e) => setPromptGuidelines(e.target.value)}
                  placeholder="Tuliskan pedoman struktur dan gaya penyusunan dokumen..."
                />
              </div>
              <Button
                onClick={() => savePromptMutation.mutate()}
                disabled={!promptRole.trim() || !promptGuidelines.trim() || savePromptMutation.isPending}
              >
                {savePromptMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Publikasikan Prompt Dinamis
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 4: DOCUMENT TEMPLATES & EDUCATION REFERENCES */}
      {tab === 'catalog' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Public Document Templates ({configs?.documentTemplates.length ?? 0})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {(configs?.documentTemplates ?? []).map((t) => (
                <div key={t.id} className="flex items-center justify-between border border-border rounded-lg p-2.5">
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

      {/* TAB 5: SYSTEM SETTINGS, USAGE LIMITS & MAINTENANCE MODE */}
      {tab === 'settings' && (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>System Settings, Usage Limits & Maintenance Mode</CardTitle>
            <CardDescription>Pengaturan global platform yang langsung diterapkan pada backend guard.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex items-center justify-between rounded-lg border border-amber-500/40 bg-amber-500/10 p-3.5 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="h-5 w-5 text-amber-600" />
                <div>
                  <p className="text-sm font-semibold">Maintenance Mode</p>
                  <p className="text-xs text-muted-foreground">Hentikan sementara permintaan generasi AI selama pemeliharaan.</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
                className="h-4 w-4"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Rate Limit (Requests / Menit)</Label>
                <Input type="number" value={reqPerMin} onChange={(e) => setReqPerMin(Number(e.target.value))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Rate Limit (Requests / Hari)</Label>
                <Input type="number" value={reqPerDay} onChange={(e) => setReqPerDay(Number(e.target.value))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Kuota Bulanan Paket FREE</Label>
                <Input type="number" value={freeQuota} onChange={(e) => setFreeQuota(Number(e.target.value))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Kuota Bulanan Paket PRO</Label>
                <Input type="number" value={proQuota} onChange={(e) => setProQuota(Number(e.target.value))} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs">Kuota Bulanan Paket INSTITUTION</Label>
                <Input type="number" value={instQuota} onChange={(e) => setInstQuota(Number(e.target.value))} />
              </div>
            </div>

            <Button onClick={() => saveSettingsMutation.mutate()} disabled={saveSettingsMutation.isPending}>
              {saveSettingsMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Simpan System Settings
            </Button>
          </CardContent>
        </Card>
      )}

      {/* TAB 6: AUDIT TRAIL & ERROR LOGS */}
      {tab === 'logs' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Admin Audit Trail (Immutable)</CardTitle>
              <CardDescription>Setiap operasi administratif tercatat otomatis di Firestore.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-96 overflow-y-auto text-xs">
              {(analytics?.auditLogs ?? []).map((log) => (
                <div key={log.id} className="rounded-lg border border-border p-2.5 space-y-0.5">
                  <div className="flex justify-between">
                    <span className="font-semibold text-primary">{log.action}</span>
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
              <CardTitle className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-destructive" /> Error Logs</CardTitle>
              <CardDescription>Log error backend Cloud Functions & AI generation.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-96 overflow-y-auto text-xs">
              {(analytics?.errorLogs ?? []).length === 0 ? (
                <p className="text-muted-foreground">Tidak ada error kritis tercatat.</p>
              ) : (
                (analytics?.errorLogs ?? []).map((err) => (
                  <div key={err.id} className="rounded-lg border border-destructive/30 bg-destructive/5 p-2.5">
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
    </div>
  );
}
