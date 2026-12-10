import { cn } from '@/lib/utils';

interface BrandMarkProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  subtitle?: string;
  inverted?: boolean;
}

export function BrandMark({
  className,
  size = 'md',
  showText = true,
  subtitle = 'Intelligent Teaching Workspace',
  inverted = false,
}: BrandMarkProps) {
  const iconDims =
    size === 'sm' ? 'h-8 w-8 rounded-lg' : size === 'lg' ? 'h-11 w-11 rounded-xl' : 'h-9 w-9 rounded-xl';

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          'relative flex items-center justify-center shrink-0 overflow-hidden shadow-xs',
          inverted
            ? 'bg-white/15 border border-white/25 text-white'
            : 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white ring-1 ring-inset ring-white/20',
          iconDims,
        )}
      >
        {/* Geometric Book + Sparkle Vector Monogram */}
        <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
          <path
            d="M4.75 6.5A2.75 2.75 0 0 1 7.5 3.75h9A2.75 2.75 0 0 1 19.25 6.5v11A2.75 2.75 0 0 1 16.5 20.25h-9A2.75 2.75 0 0 1 4.75 17.5v-11Z"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path d="M8.5 8.5h5.5M8.5 12h7M8.5 15.5h4.25" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          <path
            d="M17.5 3.25l.7 1.55 1.55.7-1.55.7-.7 1.55-.7-1.55-1.55-.7 1.55-.7.7-1.55Z"
            fill="currentColor"
          />
        </svg>
      </div>

      {showText && (
        <div className="min-w-0 leading-none">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                'font-display font-bold tracking-tight truncate',
                size === 'lg' ? 'text-xl' : 'text-[15px]',
                inverted ? 'text-white' : 'text-foreground',
              )}
            >
              EduDoc
            </span>
            <span
              className={cn(
                'inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase',
                inverted
                  ? 'bg-white/20 text-white'
                  : 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-blue-300',
              )}
            >
              AI
            </span>
          </div>
          {subtitle && (
            <p
              className={cn(
                'text-[11px] truncate mt-1',
                inverted ? 'text-blue-100/80' : 'text-muted-foreground',
              )}
            >
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
