import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'border-primary/20 bg-primary/10 text-primary dark:text-blue-300',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        outline: 'border-border bg-card text-muted-foreground',
        success: 'border-emerald-500/20 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
        warning: 'border-amber-500/25 bg-amber-500/12 text-amber-800 dark:text-amber-300',
        info: 'border-sky-500/25 bg-sky-500/12 text-sky-700 dark:text-sky-300',
        destructive: 'border-destructive/25 bg-destructive/12 text-destructive',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

const STATUS_CONFIG: Record<string, { label: string; variant: BadgeProps['variant']; dot: string }> = {
  draft: { label: 'Draft', variant: 'warning', dot: 'bg-amber-500' },
  published: { label: 'Published', variant: 'success', dot: 'bg-emerald-500' },
  completed: { label: 'Selesai', variant: 'success', dot: 'bg-emerald-500' },
  ready: { label: 'Siap AI', variant: 'success', dot: 'bg-emerald-500' },
  active: { label: 'Aktif', variant: 'success', dot: 'bg-emerald-500' },
  archived: { label: 'Diarsipkan', variant: 'outline', dot: 'bg-slate-400' },
  suspended: { label: 'Nonaktif', variant: 'destructive', dot: 'bg-red-500' },
  failed: { label: 'Gagal', variant: 'destructive', dot: 'bg-red-500' },
  uploading: { label: 'Memproses', variant: 'info', dot: 'bg-sky-500 animate-pulse' },
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const cfg = STATUS_CONFIG[status.toLowerCase()] ?? {
    label: status,
    variant: 'secondary' as const,
    dot: 'bg-primary',
  };
  return (
    <Badge variant={cfg.variant} className={cn('pl-2', className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', cfg.dot)} aria-hidden="true" />
      <span>{cfg.label}</span>
    </Badge>
  );
}

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('animate-pulse rounded-lg bg-muted/80', className)} {...props} />;
}

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Memuat data">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-xl" />
      ))}
    </div>
  );
}
