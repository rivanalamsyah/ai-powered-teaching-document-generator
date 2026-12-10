import type React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function ChartContainer({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader className="pb-3 flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription className="text-xs mt-0.5">{description}</CardDescription>}
        </div>
        {action}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export interface BarItem {
  label: string;
  value: number;
  colorClass?: string;
  suffix?: string;
}

export function HorizontalBarChart({
  items,
  emptyLabel = 'Belum ada data untuk ditampilkan.',
}: {
  items: BarItem[];
  emptyLabel?: string;
}) {
  const total = items.reduce((acc, i) => acc + i.value, 0);
  const maxVal = Math.max(...items.map((i) => i.value), 1);

  if (items.length === 0) {
    return <p className="text-xs text-muted-foreground py-4 text-center">{emptyLabel}</p>;
  }

  return (
    <div className="space-y-3.5">
      {items.map((item) => {
        const pct = total > 0 ? Math.round((item.value / maxVal) * 100) : 0;
        const share = total > 0 ? Math.round((item.value / total) * 100) : 0;
        return (
          <div key={item.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs gap-2">
              <span className="font-medium text-foreground truncate">{item.label}</span>
              <span className="font-mono text-muted-foreground tabular-nums shrink-0">
                {item.value}
                {item.suffix ? ` ${item.suffix}` : ''}
                {total > 0 && <span className="text-[10px] opacity-75"> ({share}%)</span>}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-500',
                  item.colorClass || 'bg-gradient-to-r from-blue-600 to-indigo-500',
                )}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ScoreDistributionBars({
  scores,
  kkm = 75,
}: {
  scores: number[];
  kkm?: number;
}) {
  const buckets = [
    { label: '< 60', count: scores.filter((s) => s < 60).length, color: 'bg-rose-500' },
    { label: '60–74', count: scores.filter((s) => s >= 60 && s < kkm).length, color: 'bg-amber-500' },
    { label: `${kkm}–89`, count: scores.filter((s) => s >= kkm && s < 90).length, color: 'bg-blue-600' },
    { label: '90–100', count: scores.filter((s) => s >= 90).length, color: 'bg-emerald-500' },
  ];
  const max = Math.max(...buckets.map((b) => b.count), 1);

  return (
    <div className="grid grid-cols-4 gap-3 items-end h-28 pt-2">
      {buckets.map((b) => {
        const heightPct = Math.max(8, Math.round((b.count / max) * 100));
        return (
          <div key={b.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
            <span className="text-[11px] font-mono font-semibold text-foreground tabular-nums">{b.count}</span>
            <div className="w-full max-w-[44px] flex-1 flex items-end">
              <div
                className={cn('w-full rounded-t-lg transition-all duration-300', b.color)}
                style={{ height: `${b.count === 0 ? 8 : heightPct}%`, opacity: b.count === 0 ? 0.2 : 0.9 }}
                title={`${b.label}: ${b.count} siswa`}
              />
            </div>
            <span className="text-[10px] font-medium text-muted-foreground">{b.label}</span>
          </div>
        );
      })}
    </div>
  );
}
