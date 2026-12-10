import { Check, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';

export function evaluatePasswordStrength(password: string) {
  const checks = [
    { label: 'Minimal 8 karakter', pass: password.length >= 8 },
    { label: 'Huruf besar & kecil', pass: /[a-z]/.test(password) && /[A-Z]/.test(password) },
    { label: 'Mengandung angka', pass: /\d/.test(password) },
    { label: 'Simbol atau >= 12 karakter', pass: /[^A-Za-z0-9]/.test(password) || password.length >= 12 },
  ];
  const score = checks.filter((c) => c.pass).length;
  const label =
    password.length === 0
      ? ''
      : score <= 1
        ? 'Lemah'
        : score === 2
          ? 'Cukup'
          : score === 3
            ? 'Baik'
            : 'Sangat Kuat';
  const color =
    score <= 1
      ? 'bg-destructive'
      : score === 2
        ? 'bg-amber-500'
        : score === 3
          ? 'bg-blue-600'
          : 'bg-emerald-500';
  return { checks, score, label, color };
}

export function PasswordStrengthMeter({ password }: { password: string }) {
  if (!password) return null;
  const { checks, score, label, color } = evaluatePasswordStrength(password);

  return (
    <div className="space-y-2 pt-1" aria-live="polite">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-muted-foreground">Kekuatan kata sandi</span>
        <span className="font-semibold text-foreground">{label}</span>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((seg) => (
          <div
            key={seg}
            className={cn(
              'h-1.5 rounded-full transition-colors',
              score >= seg ? color : 'bg-muted',
            )}
          />
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-x-2 gap-y-1 pt-0.5">
        {checks.map((c) => (
          <li
            key={c.label}
            className={cn(
              'flex items-center gap-1.5 text-[11px]',
              c.pass ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground',
            )}
          >
            {c.pass ? <Check className="h-3 w-3 shrink-0" /> : <Circle className="h-2.5 w-2.5 shrink-0 opacity-50" />}
            <span className="truncate">{c.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
