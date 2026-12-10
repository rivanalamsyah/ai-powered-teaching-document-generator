import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import {
  CATEGORY_LABELS_ID,
  GENERATOR_MODULES,
  type ModuleCategory,
} from '@edudoc/shared';
import { EmptyState, FileTypeIcon, FilterBar, PageContainer, PageHeader } from '@/components/common/CommonUI';
import { ModuleIcon } from '@/components/common/ModuleIcon';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { SearchInput } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/tabs';

const CATEGORIES: Array<{ value: ModuleCategory | 'all'; label: string; badge?: number }> = [
  { value: 'all', label: 'Semua', badge: GENERATOR_MODULES.length },
  { value: 'perencanaan', label: CATEGORY_LABELS_ID.perencanaan },
  { value: 'bahan_ajar', label: CATEGORY_LABELS_ID.bahan_ajar },
  { value: 'asesmen', label: CATEGORY_LABELS_ID.asesmen },
  { value: 'administrasi', label: CATEGORY_LABELS_ID.administrasi },
];

export function GeneratorsHubPage() {
  const [selectedCategory, setSelectedCategory] = useState<ModuleCategory | 'all'>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return GENERATOR_MODULES.filter((m) => {
      const catOk = selectedCategory === 'all' || m.category === selectedCategory;
      const qOk =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.shortName.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [selectedCategory, search]);

  return (
    <PageContainer>
      <PageHeader
        title="Generator Dokumen AI"
        description="Pilih 1 dari 15 generator khusus dengan struktur pedagogis, schema validasi Zod, prompt spesifik, dan format ekspor profesional."
        badge={<Badge variant="default">15 Modul Spesifik</Badge>}
      />

      <FilterBar className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between space-y-0">
        <SegmentedControl
          value={selectedCategory}
          onChange={setSelectedCategory}
          options={CATEGORIES}
        />
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Cari Modul Ajar, RPP, LKPD, Rubrik..."
          className="w-full lg:w-72"
        />
      </FilterBar>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-5 w-5" />}
          title="Generator tidak ditemukan"
          description="Coba ubah kata kunci pencarian atau pilih kategori Semua."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((mod) => (
            <Link key={mod.id} to={mod.route} className="group focus-visible:outline-none">
              <Card interactive className="h-full flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      <ModuleIcon name={mod.icon} className="h-5 w-5" />
                    </div>
                    <Badge variant="outline">{CATEGORY_LABELS_ID[mod.category]}</Badge>
                  </div>
                  <CardTitle className="group-hover:text-primary transition-colors">{mod.name}</CardTitle>
                  <CardDescription className="line-clamp-2 text-xs">{mod.description}</CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/70">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {mod.supportedExports.map((fmt) => (
                        <span
                          key={fmt}
                          className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] uppercase text-muted-foreground"
                        >
                          <FileTypeIcon format={fmt} className="h-3 w-3" />
                          {fmt}
                        </span>
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary shrink-0">
                      Buat
                      <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </PageContainer>
  );
}
