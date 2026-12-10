import { cn } from '@/lib/utils';

export function Avatar({
  src,
  name,
  size = 'md',
  className,
}: {
  src?: string | null;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const dims =
    size === 'sm'
      ? 'h-7 w-7 text-[11px]'
      : size === 'lg'
        ? 'h-12 w-12 text-sm'
        : size === 'xl'
          ? 'h-16 w-16 text-base'
          : 'h-8 w-8 text-xs';

  const initials = (name || 'P')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (src) {
    return (
      <img
        src={src}
        alt={name || 'Avatar Pengguna'}
        className={cn('rounded-full object-cover border border-border shrink-0', dims, className)}
      />
    );
  }

  return (
    <div
      className={cn(
        'flex items-center justify-center rounded-full bg-gradient-to-br from-blue-600/15 to-indigo-600/20 text-primary font-semibold border border-primary/20 shrink-0 select-none',
        dims,
        className,
      )}
      aria-label={name || 'Avatar'}
    >
      {initials || 'P'}
    </div>
  );
}

export function AvatarGroup({
  items,
  max = 4,
}: {
  items: Array<{ name: string; src?: string }>;
  max?: number;
}) {
  const visible = items.slice(0, max);
  const rest = items.length - visible.length;
  return (
    <div className="flex items-center -space-x-2">
      {visible.map((item, idx) => (
        <Avatar key={idx} src={item.src} name={item.name} size="sm" className="ring-2 ring-background" />
      ))}
      {rest > 0 && (
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground ring-2 ring-background">
          +{rest}
        </span>
      )}
    </div>
  );
}
