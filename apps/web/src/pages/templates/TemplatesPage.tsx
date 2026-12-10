import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { LayoutTemplate, Plus, Search, Star } from 'lucide-react';
import {
  GENERATOR_MODULES,
  MODULE_MAP,
  type EducationLevelCode,
  type GeneratorModuleId,
} from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { catalogService } from '@/services/catalogService';
import { authService } from '@/services/authService';
import { EmptyState, PageHeader } from '@/components/common/CommonUI';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge, Skeleton } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input, Label, Select, Textarea } from '@/components/ui/input';

const TEMPLATE_GROUPS: Array<{ id: string; label: string; moduleIds?: GeneratorModuleId[] }> = [
  { id: 'all', label: 'Semua Template' },
  { id: 'modul-ajar', label: 'Modul Ajar', moduleIds: ['modul-ajar'] },
  { id: 'rpp', label: 'RPP', moduleIds: ['rpp'] },
  { id: 'lkpd', label: 'LKPD', moduleIds: ['lkpd'] },
  { id: 'soal', label: 'Soal & Asesmen', moduleIds: ['assessment', 'question-bank', 'quiz', 'hots-questions'] },
  { id: 'rubrik', label: 'Rubrik', moduleIds: ['rubric'] },
  { id: 'materi', label: 'Materi & Bahan Ajar', moduleIds: ['teaching-materials'] },
  { id: 'prota', label: 'Prota & Promes', moduleIds: ['prota-promes', 'academic-planner'] },
  { id: 'laporan', label: 'Laporan & Jurnal', moduleIds: ['student-report', 'teaching-journal', 'remedial-enrichment'] },
];

export function TemplatesPage() {
  const { firebaseUser, userSettings, setUserSettings } = useAuthStore();
  const uid = firebaseUser?.uid;
  const queryClient = useQueryClient();

  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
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
    const activeGroup = TEMPLATE_GROUPS.find((g) => g.id === groupFilter);
    return templates.filter((t) => {
      const groupOk = !activeGroup?.moduleIds || activeGroup.moduleIds.includes(t.moduleType);
      const qOk =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q));
      return groupOk && qOk;
    });
  }, [groupFilter, search, templates]);

  return (
    <div>
      <PageHeader
        title="Perpustakaan Template Dokumen"
        description="Template siap pakai untuk Modul Ajar, RPP, LKPD, Soal, Rubrik, Materi, Prota & Promes, serta Laporan Siswa."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Buat Template Kustom
          </Button>
        }
      />

      {/* Category Pills + Search */}
      <div className="flex flex-col gap-3 mb-6">
        <div className="flex flex-wrap gap-1.5">
          {TEMPLATE_GROUPS.map((g) => (
            <Button
              key={g.id}
              size="sm"
              variant={groupFilter === g.id ? 'default' : 'outline'}
              onClick={() => setGroupFilter(g.id)}
            >
              {g.label}
            </Button>
          ))}
        </div>
        <div className="relative max-w-sm">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari template berdasarkan nama atau tag..."
            className="pl-9"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<LayoutTemplate className="h-6 w-6" />}
          title="Belum ada template di kategori ini"
          description="Jalankan script seed Firestore (npm run seed) untuk mengisi template standar atau buat template kustom Anda sendiri."
          action={<Button onClick={() => setCreateOpen(true)}>Buat Template Kustom</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tpl) => {
            const isFav = favoriteIds.has(tpl.id);
            return (
              <Card key={tpl.id} className="flex flex-col justify-between">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <Badge variant="secondary">{MODULE_MAP[tpl.moduleType]?.shortName || tpl.moduleType}</Badge>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(tpl.id)}
                      className="p-1 rounded-md hover:bg-muted cursor-pointer"
                      aria-label="Favoritkan template"
                    >
                      <Star className={`h-4 w-4 ${isFav ? 'fill-amber-400 text-amber-500' : 'text-muted-foreground'}`} />
                    </button>
                  </div>
                  <CardTitle>{tpl.name}</CardTitle>
                  <CardDescription>{tpl.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {tpl.structurePreset.length > 0 && (
                    <div className="text-[11px] text-muted-foreground">
                      <span className="font-medium text-foreground">Struktur: </span>
                      {tpl.structurePreset.join(' → ')}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1">
                    {tpl.tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="text-[10px]">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  <Button asChild className="w-full" size="sm">
                    <Link to={`/generators/${tpl.moduleType}?templateId=${tpl.id}`}>Gunakan Template</Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Buat Template Kustom</DialogTitle>
            <DialogDescription>Simpan konfigurasi template untuk digunakan kembali di kelas Anda.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Nama Template</Label>
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Contoh: Modul Ajar Informatika Fase E" />
            </div>
            <div className="space-y-1.5">
              <Label>Modul Generator</Label>
              <Select value={newModule} onChange={(e) => setNewModule(e.target.value as GeneratorModuleId)}>
                {GENERATOR_MODULES.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Jenjang</Label>
              <Select value={newLevel} onChange={(e) => setNewLevel(e.target.value as EducationLevelCode | 'all')}>
                <option value="all">Semua Jenjang</option>
                <option value="sd">SD</option>
                <option value="smp">SMP</option>
                <option value="sma">SMA</option>
                <option value="smk">SMK</option>
                <option value="pt">Perguruan Tinggi</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Deskripsi</Label>
              <Textarea value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Jelaskan kegunaan dan struktur template ini..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Batal</Button>
            <Button
              disabled={!newName.trim() || createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              Simpan Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
