import { Link } from 'react-router-dom';
import { ArrowLeft, FileQuestion } from 'lucide-react';
import { BrandMark } from '@/components/common/BrandMark';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-background p-6 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-saas-grid opacity-40" />
      <div className="relative z-10 max-w-md w-full rounded-2xl border border-border bg-card p-8 text-center shadow-sm space-y-5">
        <div className="flex justify-center">
          <BrandMark size="sm" subtitle="" />
        </div>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-primary">
          <FileQuestion className="h-7 w-7" />
        </div>
        <div className="space-y-1.5">
          <p className="font-mono text-xs font-semibold text-primary uppercase tracking-wider">Error 404</p>
          <h1 className="font-display text-2xl font-bold text-foreground">Halaman Tidak Ditemukan</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Alamat yang Anda tuju tidak tersedia atau telah dipindahkan.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 justify-center pt-1">
          <Button asChild variant="ai">
            <Link to="/dashboard">
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Dashboard
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/generators">Buka Generator AI</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
