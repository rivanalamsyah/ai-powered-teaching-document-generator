import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ClockAlert, Loader2, LogIn, ShieldAlert } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/button';

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const mode = searchParams.get('mode');
    const oobCode = searchParams.get('oobCode');
    if (mode === 'resetPassword' && oobCode) {
      navigate(`/reset-password?oobCode=${encodeURIComponent(oobCode)}`, { replace: true });
      return;
    }
    if (mode === 'verifyEmail' && oobCode) {
      navigate(`/verify-email?oobCode=${encodeURIComponent(oobCode)}`, { replace: true });
      return;
    }
    const timer = window.setTimeout(() => navigate('/dashboard', { replace: true }), 900);
    return () => window.clearTimeout(timer);
  }, [navigate, searchParams]);

  return (
    <AuthLayout
      title="Menyelesaikan Autentikasi"
      description="Mohon tunggu sebentar, kami sedang memverifikasi sesi EduDoc AI Anda."
    >
      <div className="py-10 flex flex-col items-center gap-3 text-sm text-muted-foreground">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
        <span>Mengalihkan ke workspace Anda...</span>
      </div>
    </AuthLayout>
  );
}

export function SessionExpiredPage() {
  return (
    <AuthLayout
      title="Sesi Anda Telah Berakhir"
      description="Demi keamanan data perangkat ajar Anda, sesi autentikasi telah kedaluwarsa. Silakan masuk kembali."
    >
      <div className="text-center space-y-4 py-2">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
          <ClockAlert className="h-6 w-6" />
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Seluruh dokumen yang telah tersimpan aman di Cloud Firestore dan dapat langsung dilanjutkan setelah Anda masuk kembali.
        </p>
        <Button asChild variant="ai" className="w-full" size="lg">
          <Link to="/login">
            <LogIn className="h-4 w-4" />
            Masuk Kembali
          </Link>
        </Button>
      </div>
    </AuthLayout>
  );
}

export function UnauthorizedPage() {
  return (
    <AuthLayout
      title="Akses Tidak Diizinkan (403)"
      description="Akun Anda tidak memiliki hak akses (RBAC) untuk membuka halaman administratif ini."
    >
      <div className="text-center space-y-4 py-2">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Halaman ini khusus untuk role <strong>admin</strong> yang terverifikasi. Jika Anda merasa ini keliru, hubungi administrator instansi Anda.
        </p>
        <Button asChild variant="outline" className="w-full">
          <Link to="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Dashboard
          </Link>
        </Button>
      </div>
    </AuthLayout>
  );
}
