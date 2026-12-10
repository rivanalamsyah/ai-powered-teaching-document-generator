import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowRight, Eye, LayoutTemplate, Plus, Sparkles, Star } from 'lucide-react';
import {
  GENERATOR_MODULES,
  MODULE_MAP,
  type DocumentTemplate,
  type EducationLevelCode,
  type GeneratorModuleId,
} from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { catalogService } from '@/services/catalogService';
import { authService } from '@/services/authService';
import { EmptyState, FilterBar, PageContainer, PageHeader } from '@/components/common/CommonUI';
import { ModuleIcon } from '@/components/common/ModuleIcon';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge, Skeleton } from '@/components/ui/badge';
import { Button, IconButton } from '@/components/ui/button';
import { FormField, Input, Label, SearchInput, Select, Textarea } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const TEMPLATE_GROUPS: Array<{ value: string; label: string; moduleIds?: GeneratorModuleId[] }> = [
  { value: 'all', label: 'Semua' },
  { value: 'modul-ajar', label: 'Modul Ajar', moduleIds: ['modul-ajar'] },
  { value: 'rpp', label: 'RPP', moduleIds: ['rpp'] },
  { value: 'lkpd', label: 'LKPD', moduleIds: ['lkpd'] },
  { value: 'soal', label: 'Soal & Asesmen', moduleIds: ['assessment', 'question-bank', 'quiz', 'hots-questions'] },
  { value: 'rubrik', label: 'Rubrik', moduleIds: ['rubric'] },
  { value: 'materi', label: 'Bahan Ajar', moduleIds: ['teaching-materials'] },
  { value: 'prota', label: 'Prota & Promes', moduleIds: ['prota-promes', 'academic-planner'] },
  { value: 'laporan', label: 'Laporan', moduleIds: ['student-report', 'teaching-journal', 'remedial-enrichment'] },
];

export function TemplatesPage() {
  const { firebaseUser, userSettings, setUserSettings } = useAuthStore();
  const uid = firebaseUser?.uid;
  const queryClient = useQueryClient();

  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [previewTarget, setPreviewTarget] = useState<DocumentTemplate | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newModule, setNewModule] = useState<GeneratorModuleId>('modul-ajar');
  const [newLevel, setNewLevel] = useState<EducationLevelCode | 'all'>('all');

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['templates', uid],
    queryFn: () => catalogService.listTemplates(uid!),
    enabled: Boolean(uid),
  });

  const favoriteIds = new Set(userSettings?.favoriteTemplateIds ?? []);

  const toggleFavorite = async (tplId: string) => {
    if (!uid) return;
    const next = new Set(favoriteIds);
    if (next.has(tplId)) next.delete(tplId);
    else next.add(tplId);
    const updated = await authService.updateUserSettings(uid, {
      favoriteTemplateIds: Array.from(next),
    });
    setUserSettings(updated);
    toast.success(next.has(tplId) ? 'Ditambahkan ke template favorit.' : 'Dihapus dari favorit.');
  };

  const createMutation = useMutation({
    mutationFn: () =>
      catalogService.createCustomTemplate(uid!, {
        moduleType: newModule,
        category: MODULE_MAP[newModule].category,
        name: newName.trim(),
        description: newDesc.trim(),
        educationLevelCode: newLevel,
        defaultValues: {},
        structurePreset: ['Identitas', 'Komponen Inti', 'Asesmen', 'Lampiran'],
        tags: [MODULE_MAP[newModule].shortName, 'Kustom'],
      }),
    onSuccess: () => {
      toast.success('Template kustom berhasil disimpan ke Firestore.');
      setCreateOpen(false);
      setNewName('');
      setNewDesc('');
      queryClient.invalidateQueries({ queryKey: ['templates', uid] });
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const activeGroup = TEMPLATE_GROUPS.find((g) => g.value === groupFilter);
    return templates.filter((t) => {
      if (onlyFavorites && !favoriteIds.has(t.id)) return false;
      const groupOk = !activeGroup?.moduleIds || activeGroup.moduleIds.includes(t.moduleType);
      const qOk =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q));
      return groupOk && qOk;
    });
  }, [favoriteIds, groupFilter, onlyFavorites, search, templates]);

  return (
    <PageContainer>
      <PageHeader
        title="Perpustakaan Template Dokumen"
        description="Jelajahi, pratinjau struktur, favoritkan, atau buat template kustom untuk Modul Ajar, RPP, LKPD, Soal, Rubrik, dan Laporan."
        badge={<Badge variant="secondary">{filtered.length} template</Badge>}
        actions={
          <Button variant="ai" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Buat Template Kustom
          </Button>
        }
      />

      <FilterBar>
        <SegmentedControl
          value={groupFilter}
          onChange={setGroupFilter}
          options={TEMPLATE_GROUPS.map((g) => ({ value: g.value, label: g.label }))}
        />
        <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between pt-2 border-t border-border/70">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari template berdasarkan nama, topik, atau tag..."
            className="w-full sm:max-w-sm"
          />
          <Button
            size="sm"
            variant={onlyFavorites ? 'default' : 'outline'}
            onClick={() => setOnlyFavorites((v) => !v)}
          >
            <Star className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
            {onlyFavorites ? 'Hanya Favorit' : 'Template Favorit'}
          </Button>
        </div>
      </FilterBar>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-52 rounded-xl" />
          <Skeleton className="h-52 rounded-xl" />
          <Skeleton className="h-52 rounded-xl" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<LayoutTemplate className="h-6 w-6" />}
          title="Belum ada template di kategori ini"
          description="Buat template kustom sesuai format satuan pendidikan Anda atau pilih kategori lainnya."
          action={<Button variant="ai" onClick={() => setCreateOpen(true)}>Buat Template Kustom</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tpl) => {
            const isFav = favoriteIds.has(tpl.id);
            const mod = MODULE_MAP[tpl.moduleType];
            return (
              <Card key={tpl.id} interactive className="flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary text-primary">
                        <ModuleIcon name={mod?.icon || 'FileText'} className="h-4 w-4" />
                      </span>
                      <Badge variant="secondary">{mod?.shortName || tpl.moduleType}</Badge>
                    </div>
                    <IconButton
                      label="Favoritkan template"
                      className="h-8 w-8"
                      onClick={() => toggleFavorite(tpl.id)}
                    >
                      <Star className={`h-4 w-4 ${isFav ? 'fill-amber-400 text-amber-500' : 'text-muted-foreground'}`} />
                    </IconButton>
                  </div>
                  <CardTitle className="text-sm">{tpl.name}</CardTitle>
                  <CardDescription className="text-xs line-clamp-2">{tpl.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 pt-0">
                  {tpl.structurePreset.length > 0 && (
                    <div className="rounded-lg bg-surface/80 border border-border/60 p-2.5 text-[11px] text-muted-foreground line-clamp-2">
                      <span className="font-semibold text-foreground">Struktur: </span>
                      {tpl.structurePreset.join(' → ')}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1">
                    {tpl.tags.slice(0, 4).map((tag) => (
                      <Badge key={tag} variant="outline" className="text-[10px]">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-border/70">
                    <Button size="sm" variant="outline" onClick={() => setPreviewTarget(tpl)}>
                      <Eye className="h-3.5 w-3.5" />
                      Detail
                    </Button>
                    <Button asChild size="sm" variant="ai" className="flex-1">
                      <Link to={`/generators/${tpl.moduleType}?templateId=${tpl.id}`}>
                        Gunakan
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Template Detail Preview Dialog */}
      <Dialog open={Boolean(previewTarget)} onOpenChange={(o) => !o && setPreviewTarget(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{previewTarget?.name}</DialogTitle>
            <DialogDescription>{previewTarget?.description}</DialogDescription>
          </DialogHeader>
          {previewTarget && (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">{MODULE_MAP[previewTarget.moduleType]?.name}</Badge>
                <Badge variant="outline" className="uppercase">Jenjang: {previewTarget.educationLevelCode}</Badge>
                <Badge variant="outline">{previewTarget.isPublic ? 'Template Resmi' : 'Template Kustom'}</Badge>
              </div>
              <div className="rounded-xl border border-border bg-surface/60 p-4 space-y-2">
                <p className="font-semibold text-foreground">Susunan Bagian Dokumen</p>
                <ol className="list-decimal pl-4 space-y-1 text-muted-foreground">
                  {previewTarget.structurePreset.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewTarget(null)}>Tutup</Button>
            {previewTarget && (
              <Button asChild variant="ai">
                <Link to={`/generators/${previewTarget.moduleType}?templateId=${previewTarget.id}`}>
                  <Sparkles className="h-3.5 w-3.5" />
                  Gunakan Template Ini
                </Link>
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Custom Template Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Buat Template Kustom</DialogTitle>
            <DialogDescription>Simpan konfigurasi template untuk digunakan kembali di kelas Anda.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3.5">
            <FormField>
              <Label>Nama Template *</Label>
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Contoh: Modul Ajar Informatika Fase E" />
            </FormField>
            <FormField>
              <Label>Modul Generator</Label>
              <Select value={newModule} onChange={(e) => setNewModule(e.target.value as GeneratorModuleId)}>
                {GENERATOR_MODULES.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </Select>
            </FormField>
            <FormField>
              <Label>Jenjang</Label>
              <Select value={newLevel} onChange={(e) => setNewLevel(e.target.value as EducationLevelCode | 'all')}>
                <option value="all">Semua Jenjang</option>
                <option value="sd">SD</option>
                <option value="smp">SMP</option>
                <option value="sma">SMA</option>
                <option value="smk">SMK</option>
                <option value="pt">Perguruan Tinggi</option>
              </Select>
            </FormField>
            <FormField>
              <Label>Deskripsi</Label>
              <Textarea value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Jelaskan kegunaan dan struktur template ini..." />
            </FormField>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Batal</Button>
            <Button variant="ai" disabled={!newName.trim()} loading={createMutation.isPending} onClick={() => createMutation.mutate()}>
              Simpan Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
