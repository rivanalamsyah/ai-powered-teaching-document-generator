import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Sparkles } from 'lucide-react';
import {
  CATEGORY_LABELS_ID,
  GENERATOR_MODULES,
  type ModuleCategory,
} from '@edudoc/shared';
import { PageHeader } from '@/components/common/CommonUI';
import { ModuleIcon } from '@/components/common/ModuleIcon';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const CATEGORIES: Array<{ id: ModuleCategory | 'all'; label: string }> = [
  { id: 'all', label: 'Semua (15)' },
  { id: 'perencanaan', label: CATEGORY_LABELS_ID.perencanaan },
  { id: 'bahan_ajar', label: CATEGORY_LABELS_ID.bahan_ajar },
  { id: 'asesmen', label: CATEGORY_LABELS_ID.asesmen },
  { id: 'administrasi', label: CATEGORY_LABELS_ID.administrasi },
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
    <div>
      <PageHeader
        title="Generator Dokumen AI"
        description="Pilih 1 dari 15 generator khusus dengan struktur pedagogis, validasi, dan format ekspor masing-masing."
      />

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between mb-6">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <Button
              key={cat.id}
              size="sm"
              variant={selectedCategory === cat.id ? 'default' : 'outline'}
              onClick={() => setSelectedCategory(cat.id)}
            >
              {cat.label}
            </Button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari generator..."
            className="pl-9"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((mod) => (
          <Link key={mod.id} to={mod.route} className="group">
            <Card className="h-full flex flex-col justify-between hover:border-primary/60 hover:shadow-sm transition-all">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <ModuleIcon name={mod.icon} className="h-5 w-5" />
                  </div>
                  <Badge variant="outline">{CATEGORY_LABELS_ID[mod.category]}</Badge>
                </div>
                <CardTitle className="group-hover:text-primary transition-colors">{mod.name}</CardTitle>
                <CardDescription className="line-clamp-2">{mod.description}</CardDescription>
              </CardHeader>
              <CardContent className="pt-0 flex items-center justify-between">
                <div className="flex flex-wrap gap-1">
                  {mod.supportedExports.map((fmt) => (
                    <Badge key={fmt} variant="secondary" className="text-[10px] uppercase">
                      {fmt}
                    </Badge>
                  ))}
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                  <Sparkles className="h-3.5 w-3.5" />
                  Buat
                </span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
