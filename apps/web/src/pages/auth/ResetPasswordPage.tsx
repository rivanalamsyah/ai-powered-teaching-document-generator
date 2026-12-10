import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import { authService, formatFirebaseAuthError } from '@/services/authService';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { PasswordStrengthMeter } from '@/components/auth/PasswordStrengthMeter';
import { ErrorState, SuccessState } from '@/components/common/CommonUI';
import { Button } from '@/components/ui/button';
import { FormError, FormField, Input, Label } from '@/components/ui/input';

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
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetForm>({ resolver: zodResolver(resetSchema), mode: 'onChange' });

  const watchedPassword = watch('password', '');

  useEffect(() => {
    if (!oobCode) {
      setCodeError('Kode reset kata sandi tidak ditemukan atau sudah kedaluwarsa. Silakan minta tautan baru.');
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
    <AuthLayout
      title="Atur Ulang Kata Sandi"
      description={
        targetEmail
          ? `Buat kata sandi baru yang kuat untuk akun ${targetEmail}.`
          : 'Memverifikasi validitas tautan pemulihan kata sandi Anda.'
      }
    >
      {verifying ? (
        <div className="py-10 flex flex-col items-center gap-3 text-sm text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span>Memverifikasi tautan reset...</span>
        </div>
      ) : codeError ? (
        <div className="space-y-4">
          <ErrorState title="Tautan Tidak Valid / Kedaluwarsa" description={codeError} />
          <Button asChild className="w-full">
            <Link to="/forgot-password">Minta Tautan Reset Baru</Link>
          </Button>
        </div>
      ) : completed ? (
        <SuccessState
          title="Kata Sandi Berhasil Diperbarui"
          description="Akun Anda sekarang aman menggunakan kata sandi baru. Silakan masuk kembali."
          action={
            <Button asChild variant="ai" className="w-full">
              <Link to="/login">Masuk Sekarang</Link>
            </Button>
          }
        />
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField>
            <Label htmlFor="password">Kata Sandi Baru</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Minimal 8 karakter"
                className="pr-10"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <FormError message={errors.password?.message} />
          </FormField>

          <PasswordStrengthMeter password={watchedPassword} />

          <FormField>
            <Label htmlFor="confirmPassword">Konfirmasi Kata Sandi Baru</Label>
            <Input
              id="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              placeholder="Ulangi kata sandi baru"
              {...register('confirmPassword')}
            />
            <FormError message={errors.confirmPassword?.message} />
          </FormField>

          <Button type="submit" variant="ai" className="w-full" size="lg" loading={isSubmitting}>
            {!isSubmitting && <KeyRound className="h-4 w-4" />}
            Simpan Kata Sandi Baru
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
