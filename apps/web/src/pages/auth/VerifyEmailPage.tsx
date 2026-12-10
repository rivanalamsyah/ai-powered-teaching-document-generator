import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { BookOpenCheck, CheckCircle2, Loader2, MailCheck, RefreshCw, Send } from 'lucide-react';
import { authService, formatFirebaseAuthError } from '@/services/authService';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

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
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center gap-2 text-primary mb-1">
            <BookOpenCheck className="h-6 w-6" />
            <span className="font-bold text-lg">EduDoc AI</span>
          </div>
          <CardTitle className="text-2xl">Verifikasi Alamat Email</CardTitle>
          <CardDescription>
            Pastikan alamat email Anda aktif untuk keamanan akun dan notifikasi dokumen.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {applyingCode ? (
            <div className="py-8 flex flex-col items-center gap-3 text-sm text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              Memproses kode verifikasi email...
            </div>
          ) : verified ? (
            <div className="text-center py-4 space-y-3">
              <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
              <p className="text-base font-semibold">Email Berhasil Diverifikasi!</p>
              <p className="text-xs text-muted-foreground">
                Akun EduDoc AI Anda kini aktif sepenuhnya.
              </p>
              <Button asChild className="w-full">
                <Link to="/dashboard">Lanjut ke Dashboard</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-lg bg-secondary/50 p-4 text-center space-y-2">
                <MailCheck className="h-9 w-9 text-primary mx-auto" />
                <p className="text-sm font-medium text-foreground">
                  Tautan verifikasi dikirim ke{' '}
                  <span className="font-semibold">{firebaseUser?.email || 'email Anda'}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  Periksa kotak masuk atau folder spam, lalu klik tautan verifikasi yang tersedia.
                </p>
              </div>

              <div className="space-y-2">
                <Button className="w-full" onClick={handleCheckStatus} disabled={checking}>
                  {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  Saya Sudah Verifikasi
                </Button>
                <Button variant="outline" className="w-full" onClick={handleResend} disabled={resending}>
                  {resending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Kirim Ulang Email Verifikasi
                </Button>
                <Button variant="ghost" asChild className="w-full">
                  <Link to="/dashboard">Lanjutkan ke Dashboard Nanti</Link>
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
