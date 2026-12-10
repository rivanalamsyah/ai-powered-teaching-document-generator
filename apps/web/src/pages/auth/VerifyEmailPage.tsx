import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Loader2, MailCheck, RefreshCw, Send } from 'lucide-react';
import { authService, formatFirebaseAuthError } from '@/services/authService';
import { useAuthStore } from '@/stores/authStore';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { SuccessState } from '@/components/common/CommonUI';
import { Button } from '@/components/ui/button';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const oobCode = searchParams.get('oobCode');
  const navigate = useNavigate();
  const { firebaseUser } = useAuthStore();

  const [verified, setVerified] = useState(Boolean(firebaseUser?.emailVerified));
  const [applyingCode, setApplyingCode] = useState(Boolean(oobCode));
  const [resending, setResending] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!oobCode) return;
    authService
      .applyEmailVerificationCode(oobCode)
      .then(() => {
        setVerified(true);
        toast.success('Email Anda berhasil diverifikasi!');
      })
      .catch((err) => {
        toast.error(formatFirebaseAuthError(err));
      })
      .finally(() => setApplyingCode(false));
  }, [oobCode]);

  const handleResend = async () => {
    setResending(true);
    try {
      await authService.sendVerificationEmail();
      toast.success('Email verifikasi baru telah dikirim ke kotak masuk Anda.');
    } catch (err) {
      toast.error(formatFirebaseAuthError(err));
    } finally {
      setResending(false);
    }
  };

  const handleCheckStatus = async () => {
    setChecking(true);
    try {
      const updated = await authService.reloadCurrentUser();
      if (updated?.emailVerified) {
        setVerified(true);
        toast.success('Email terverifikasi! Mengalihkan ke Dashboard...');
        navigate('/dashboard', { replace: true });
      } else {
        toast.info('Email belum terverifikasi. Silakan klik tautan pada email yang kami kirim.');
      }
    } catch (err) {
      toast.error(formatFirebaseAuthError(err));
    } finally {
      setChecking(false);
    }
  };

  return (
    <AuthLayout
      title="Verifikasi Alamat Email"
      description="Pastikan email Anda aktif untuk keamanan akun dan perlindungan data perangkat ajar."
    >
      {applyingCode ? (
        <div className="py-10 flex flex-col items-center gap-3 text-sm text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span>Memproses kode verifikasi email...</span>
        </div>
      ) : verified ? (
        <SuccessState
          title="Email Berhasil Diverifikasi"
          description="Akun EduDoc AI Anda telah aktif sepenuhnya."
          action={
            <Button asChild variant="ai" className="w-full">
              <Link to="/dashboard">Lanjut ke Dashboard</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-secondary/40 p-5 text-center space-y-2">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <MailCheck className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              Tautan dikirim ke <span className="text-primary">{firebaseUser?.email || 'email Anda'}</span>
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Periksa kotak masuk atau folder spam, lalu klik tautan verifikasi yang tersedia.
            </p>
          </div>

          <div className="space-y-2">
            <Button variant="ai" className="w-full" onClick={handleCheckStatus} loading={checking}>
              {!checking && <RefreshCw className="h-4 w-4" />}
              Saya Sudah Verifikasi
            </Button>
            <Button variant="outline" className="w-full" onClick={handleResend} loading={resending}>
              {!resending && <Send className="h-4 w-4" />}
              Kirim Ulang Email Verifikasi
            </Button>
            <Button variant="ghost" asChild className="w-full">
              <Link to="/dashboard">Lanjutkan ke Dashboard Nanti</Link>
            </Button>
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
