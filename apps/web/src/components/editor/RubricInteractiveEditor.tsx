import { useMemo, useState } from 'react';
import { Calculator, Plus, Save, Trash2 } from 'lucide-react';
import type { RubricOutput } from '@edudoc/shared';
import { Button, IconButton } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

interface RubricInteractiveEditorProps {
  initialRubric: RubricOutput;
  onApplyRubric: (updated: RubricOutput) => void;
}

export function RubricInteractiveEditor({
  initialRubric,
  onApplyRubric,
}: RubricInteractiveEditorProps) {
  const [rubric, setRubric] = useState<RubricOutput>(initialRubric);
  const [selectedLevels, setSelectedLevels] = useState<Record<number, number>>(() => {
    const init: Record<number, number> = {};
    const maxLevel = initialRubric.skalaPenilaian[0]?.level ?? 4;
    initialRubric.kriteria.forEach((_, idx) => {
      init[idx] = maxLevel;
    });
    return init;
  });

  const maxLevel = useMemo(
    () => Math.max(...rubric.skalaPenilaian.map((s) => s.level), 1),
    [rubric.skalaPenilaian],
  );

  const totalWeight = useMemo(
    () => rubric.kriteria.reduce((sum, k) => sum + (Number(k.bobotPersen) || 0), 0),
    [rubric.kriteria],
  );

  const calculatedScore = useMemo(() => {
    if (rubric.kriteria.length === 0) return 0;
    const weightBase = totalWeight > 0 ? totalWeight : rubric.kriteria.length * 100;
    let weighted = 0;
    rubric.kriteria.forEach((k, idx) => {
      const achieved = selectedLevels[idx] ?? maxLevel;
      const w = totalWeight > 0 ? Number(k.bobotPersen) || 0 : 100;
      weighted += (achieved / maxLevel) * w;
    });
    return Math.round((weighted / weightBase) * 100);
  }, [maxLevel, rubric.kriteria, selectedLevels, totalWeight]);

  const predicate =
    calculatedScore >= 90
      ? 'Sangat Baik (A)'
      : calculatedScore >= 80
        ? 'Baik (B)'
        : calculatedScore >= 70
          ? 'Cukup (C)'
          : 'Perlu Bimbingan (D)';

  const updateCriterion = (idx: number, patch: Partial<RubricOutput['kriteria'][number]>) => {
    setRubric((prev) => ({
      ...prev,
      kriteria: prev.kriteria.map((k, i) => (i === idx ? { ...k, ...patch } : k)),
    }));
  };

  const updateDescriptor = (critIdx: number, level: number, deskripsi: string) => {
    setRubric((prev) => ({
      ...prev,
      kriteria: prev.kriteria.map((k, i) =>
        i !== critIdx
          ? k
          : {
              ...k,
              deskriptor: k.deskriptor.map((d) => (d.level === level ? { ...d, deskripsi } : d)),
            },
      ),
    }));
  };

  const addCriterion = () => {
    setRubric((prev) => ({
      ...prev,
      kriteria: [
        ...prev.kriteria,
        {
          namaKriteria: `Kriteria Baru ${prev.kriteria.length + 1}`,
          indikator: 'Tuliskan indikator terukur',
          bobotPersen: 10,
          deskriptor: prev.skalaPenilaian.map((s) => ({
            level: s.level,
            label: s.label,
            deskripsi: `Deskriptor pencapaian level ${s.label}`,
          })),
        },
      ],
    }));
  };

  const removeCriterion = (idx: number) => {
    setRubric((prev) => ({
      ...prev,
      kriteria: prev.kriteria.filter((_, i) => i !== idx),
    }));
  };

  return (
    <div className="space-y-4">
      <Card className="border-primary/25 bg-secondary/35">
        <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shrink-0">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-semibold text-foreground">Kalkulator Nilai Rubrik Otomatis</p>
              <p className="text-xs text-muted-foreground">
                Klik level capaian pada setiap baris kriteria untuk simulasi nilai akhir siswa secara instan.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant={totalWeight === 100 ? 'success' : 'warning'}>
              Total Bobot: {totalWeight}%
            </Badge>
            <div className="text-right">
              <p className="font-display text-2xl font-bold text-primary leading-none tabular-nums">{calculatedScore}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{predicate}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle>Tabel Rubrik Interaktif</CardTitle>
            <CardDescription className="text-xs">Sunting kriteria, indikator, bobot, dan deskriptor secara langsung.</CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={addCriterion}>
              <Plus className="h-3.5 w-3.5" />
              Tambah Kriteria
            </Button>
            <Button size="sm" variant="ai" onClick={() => onApplyRubric(rubric)}>
              <Save className="h-3.5 w-3.5" />
              Terapkan ke Dokumen
            </Button>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full text-xs border-t border-border">
            <thead className="bg-surface/80 text-muted-foreground">
              <tr>
                <th className="p-3 text-left min-w-[190px] font-semibold">Kriteria & Indikator</th>
                <th className="p-3 text-left w-24 font-semibold">Bobot (%)</th>
                {rubric.skalaPenilaian.map((s) => (
                  <th key={s.level} className="p-3 text-left min-w-[170px] font-semibold">
                    {s.label} ({s.rentangSkor})
                  </th>
                ))}
                <th className="p-3 text-center w-28 font-semibold">Simulasi</th>
                <th className="p-3 w-12" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border/80">
              {rubric.kriteria.map((k, idx) => (
                <tr key={idx} className="align-top hover:bg-muted/20">
                  <td className="p-2.5 space-y-1.5">
                    <Input
                      value={k.namaKriteria}
                      onChange={(e) => updateCriterion(idx, { namaKriteria: e.target.value })}
                      className="h-8 text-xs font-semibold"
                    />
                    <Input
                      value={k.indikator || ''}
                      onChange={(e) => updateCriterion(idx, { indikator: e.target.value })}
                      placeholder="Indikator kriteria..."
                      className="h-7 text-[11px]"
                    />
                  </td>
                  <td className="p-2.5">
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={k.bobotPersen}
                      onChange={(e) => updateCriterion(idx, { bobotPersen: Number(e.target.value) })}
                      className="h-8 text-xs font-mono"
                    />
                  </td>
                  {rubric.skalaPenilaian.map((s) => {
                    const desc = k.deskriptor.find((d) => d.level === s.level)?.deskripsi ?? '';
                    return (
                      <td key={s.level} className="p-2.5">
                        <Textarea
                          rows={3}
                          value={desc}
                          onChange={(e) => updateDescriptor(idx, s.level, e.target.value)}
                          className="min-h-[64px] text-xs p-2"
                        />
                      </td>
                    );
                  })}
                  <td className="p-2.5 text-center">
                    <div className="flex flex-wrap justify-center gap-1">
                      {rubric.skalaPenilaian.map((s) => (
                        <button
                          key={s.level}
                          type="button"
                          onClick={() => setSelectedLevels((prev) => ({ ...prev, [idx]: s.level }))}
                          className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold border cursor-pointer transition-colors ${
                            (selectedLevels[idx] ?? maxLevel) === s.level
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'bg-card border-border hover:bg-muted'
                          }`}
                        >
                          {s.level}
                        </button>
                      ))}
                    </div>
                  </td>
                  <td className="p-2.5 text-center">
                    <IconButton
                      label="Hapus kriteria"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => removeCriterion(idx)}
                      disabled={rubric.kriteria.length <= 1}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
