import type React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  Presentation,
  FileCode2,
  File,
  Info,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SimpleTooltip } from '@/components/ui/tooltip';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export function PageContainer({
  children,
  className,
  maxWidth = '7xl',
}: {
  children: React.ReactNode;
  className?: string;
  maxWidth?: '4xl' | '5xl' | '6xl' | '7xl' | 'full';
}) {
  const widthMap = {
    '4xl': 'max-w-4xl',
    '5xl': 'max-w-5xl',
    '6xl': 'max-w-6xl',
    '7xl': 'max-w-7xl',
    full: 'max-w-none',
  };
  return <div className={cn('w-full mx-auto space-y-6', widthMap[maxWidth], className)}>{children}</div>;
}

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items, className }: { items: BreadcrumbItem[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={cn('flex items-center flex-wrap gap-1 text-xs text-muted-foreground', className)}>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1 min-w-0">
            {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />}
            {item.to && !isLast ? (
              <Link to={item.to} className="hover:text-foreground transition-colors truncate max-w-[160px]">
                {item.label}
              </Link>
            ) : (
              <span className={cn('truncate max-w-[220px]', isLast && 'font-medium text-foreground')}>
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  breadcrumbs,
  badge,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  badge?: React.ReactNode;
}) {
  return (
    <div className="space-y-2 pb-5 border-b border-border/80 mb-6">
      {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl sm:text-[1.65rem] font-bold tracking-tight text-foreground">
              {title}
            </h1>
            {badge}
          </div>
          {description && (
            <p className="mt-1.5 text-sm text-muted-foreground max-w-2xl leading-relaxed">{description}</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col sm:flex-row sm:items-center justify-between gap-2', className)}>
      <div>
        <h2 className="font-display text-base sm:text-lg font-semibold tracking-tight text-foreground">{title}</h2>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  hint,
  icon,
  tooltip,
  loading = false,
  accentClass = 'bg-secondary text-primary',
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ReactNode;
  tooltip?: string;
  loading?: boolean;
  accentClass?: string;
}) {
  return (
    <Card className="hover:border-primary/30 transition-colors">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-1.5 min-w-0">
            <p className="text-xs font-medium text-muted-foreground truncate">{label}</p>
            {tooltip && (
              <SimpleTooltip label={tooltip}>
                <button
                  type="button"
                  aria-label={`Info ${label}`}
                  className="text-muted-foreground/70 hover:text-foreground cursor-help"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              </SimpleTooltip>
            )}
          </div>
          <div className={cn('flex h-9 w-9 items-center justify-center rounded-xl shrink-0', accentClass)}>
            {icon}
          </div>
        </div>
        {loading ? (
          <div className="h-8 w-20 mt-3 rounded-lg bg-muted animate-pulse" />
        ) : (
          <p className="mt-2.5 font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight text-foreground tabular-nums">
            {value}
          </p>
        )}
        {hint && <p className="mt-1 text-xs text-muted-foreground truncate">{hint}</p>}
      </CardContent>
    </Card>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center',
        className,
      )}
    >
      <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary shadow-2xs">
        {icon}
      </div>
      <h3 className="font-display text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground leading-relaxed">{description}</p>
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Terjadi Kesalahan',
  description,
  onRetry,
}: {
  title?: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-10 text-center"
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-destructive/15 text-destructive">
        <AlertCircle className="h-5 w-5" />
      </div>
      <h3 className="font-display text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          Coba Lagi
        </Button>
      )}
    </div>
  );
}

export function SuccessState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/5 px-6 py-8 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
        <CheckCircle2 className="h-6 w-6" />
      </div>
      <h3 className="font-display text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-5 w-full max-w-xs">{action}</div>}
    </div>
  );
}

export function Stepper({
  steps,
  currentStep,
  onStepClick,
}: {
  steps: Array<{ id: string; label: string; description?: string }>;
  currentStep: number;
  onStepClick?: (index: number) => void;
}) {
  return (
    <ol className="grid gap-2 sm:grid-cols-3" aria-label="Tahapan formulir">
      {steps.map((step, idx) => {
        const isDone = idx < currentStep;
        const isCurrent = idx === currentStep;
        return (
          <li key={step.id}>
            <button
              type="button"
              onClick={() => onStepClick?.(idx)}
              className={cn(
                'w-full flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer',
                isCurrent
                  ? 'border-primary bg-secondary/60 shadow-2xs'
                  : isDone
                    ? 'border-emerald-500/30 bg-card hover:bg-muted/40'
                    : 'border-border bg-card/60 hover:bg-muted/40',
              )}
            >
              <span
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold shrink-0',
                  isCurrent
                    ? 'bg-primary text-primary-foreground'
                    : isDone
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-muted text-muted-foreground',
                )}
              >
                {isDone ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
              </span>
              <div className="min-w-0">
                <p className={cn('text-xs font-semibold truncate', isCurrent ? 'text-primary' : 'text-foreground')}>
                  {step.label}
                </p>
                {step.description && (
                  <p className="text-[11px] text-muted-foreground truncate">{step.description}</p>
                )}
              </div>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function ProgressIndicator({
  value,
  label,
  className,
}: {
  value: number;
  label?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-foreground">{label}</span>
          <span className="font-mono text-muted-foreground tabular-nums">{clamped}%</span>
        </div>
      )}
      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-300"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export function FileTypeIcon({ format, className }: { format: string; className?: string }) {
  const fmt = format.toLowerCase();
  if (fmt === 'xlsx' || fmt === 'csv') {
    return <FileSpreadsheet className={cn('h-4 w-4 text-emerald-600 dark:text-emerald-400', className)} />;
  }
  if (fmt === 'pptx') {
    return <Presentation className={cn('h-4 w-4 text-amber-600 dark:text-amber-400', className)} />;
  }
  if (fmt === 'pdf') {
    return <FileText className={cn('h-4 w-4 text-rose-600 dark:text-rose-400', className)} />;
  }
  if (fmt === 'docx' || fmt === 'doc') {
    return <FileText className={cn('h-4 w-4 text-blue-600 dark:text-blue-400', className)} />;
  }
  if (fmt === 'html') {
    return <FileCode2 className={cn('h-4 w-4 text-indigo-600 dark:text-indigo-400', className)} />;
  }
  return <File className={cn('h-4 w-4 text-muted-foreground', className)} />;
}

export function FilterBar({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-card p-3.5 sm:p-4 shadow-2xs space-y-3',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Ya, Lanjutkan',
  destructive = false,
  loading = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Batal
          </Button>
          <Button variant={destructive ? 'destructive' : 'default'} onClick={onConfirm} loading={loading}>
            {loading ? 'Memproses...' : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
