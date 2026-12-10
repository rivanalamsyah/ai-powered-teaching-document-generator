import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { AlertCircle, BookOpenCheck, CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { authService, formatFirebaseAuthError } from '@/services/authService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';

const resetSchema = z
  .object({
    password: z.string().min(8, 'Kata sandi baru minimal 8 karakter'),
    confirmPassword: z.string().min(8, 'Konfirmasi kata sandi wajib diisi'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Konfirmasi kata sandi tidak cocok',
    path: ['confirmPassword'],
  });
type ResetForm = z.infer<typeof resetSchema>;

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const oobCode = searchParams.get('oobCode') || '';

  const [verifying, setVerifying] = useState(true);
  const [targetEmail, setTargetEmail] = useState('');
  const [codeError, setCodeError] = useState('');
  const [completed, setCompleted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetForm>({ resolver: zodResolver(resetSchema) });

  useEffect(() => {
    if (!oobCode) {
      setCodeError('Kode reset kata sandi tidak ditemukan pada tautan. Silakan minta tautan baru.');
      setVerifying(false);
      return;
    }
    authService
      .verifyResetCode(oobCode)
      .then((email) => {
        setTargetEmail(email);
        setVerifying(false);
      })
      .catch((err) => {
        setCodeError(formatFirebaseAuthError(err));
        setVerifying(false);
      });
  }, [oobCode]);

  const onSubmit = async (data: ResetForm) => {
    try {
      await authService.confirmResetPassword(oobCode, data.password);
      setCompleted(true);
      toast.success('Kata sandi berhasil diperbarui! Silakan masuk dengan kata sandi baru.');
    } catch (err) {
      toast.error(formatFirebaseAuthError(err));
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
          <CardTitle className="text-2xl">Atur Ulang Kata Sandi</CardTitle>
          <CardDescription>
            {targetEmail ? `Buat kata sandi baru untuk ${targetEmail}` : 'Verifikasi tautan pengaturan ulang kata sandi Anda.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {verifying ? (
            <div className="py-8 flex flex-col items-center gap-3 text-sm text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              Memverifikasi tautan reset...
            </div>
          ) : codeError ? (
            <div className="text-center py-4 space-y-3">
              <AlertCircle className="h-10 w-10 text-destructive mx-auto" />
              <p className="text-sm font-medium text-foreground">{codeError}</p>
              <Button asChild className="w-full">
                <Link to="/forgot-password">Minta Tautan Reset Baru</Link>
              </Button>
            </div>
          ) : completed ? (
            <div className="text-center py-4 space-y-3">
              <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
              <p className="text-sm font-semibold">Kata Sandi Berhasil Diubah!</p>
              <p className="text-xs text-muted-foreground">
                Anda sekarang dapat masuk menggunakan kata sandi baru.
              </p>
              <Button asChild className="w-full">
                <Link to="/login">Masuk Sekarang</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="password">Kata Sandi Baru</Label>
                <Input id="password" type="password" placeholder="Minimal 8 karakter" {...register('password')} />
                {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Konfirmasi Kata Sandi Baru</Label>
                <Input id="confirmPassword" type="password" placeholder="Ulangi kata sandi baru" {...register('confirmPassword')} />
                {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>}
              </div>
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                Simpan Kata Sandi Baru
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
