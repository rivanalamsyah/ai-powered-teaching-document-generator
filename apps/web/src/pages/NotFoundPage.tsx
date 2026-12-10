import { Link } from 'react-router-dom';
import { ArrowLeft, FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="max-w-md w-full text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-primary">
          <FileQuestion className="h-7 w-7" />
        </div>
        <h1 className="text-3xl font-bold text-foreground">404 — Halaman Tidak Ditemukan</h1>
        <p className="text-sm text-muted-foreground">
          Alamat yang Anda tuju tidak tersedia atau telah dipindahkan.
        </p>
        <Button asChild>
          <Link to="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Dashboard
          </Link>
        </Button>
      </div>
    </main>
  );
}
