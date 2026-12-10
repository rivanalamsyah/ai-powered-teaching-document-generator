import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { AlertCircle, Eye, EyeOff, UserPlus } from 'lucide-react';
import { authService, formatFirebaseAuthError } from '@/services/authService';
import { isFirebaseConfigured } from '@/config/firebase';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { PasswordStrengthMeter } from '@/components/auth/PasswordStrengthMeter';
import { Button } from '@/components/ui/button';
import { FormError, FormField, Input, Label, Select } from '@/components/ui/input';

const registerSchema = z
  .object({
    displayName: z.string().min(3, 'Nama lengkap minimal 3 karakter'),
    email: z.string().email('Format email tidak valid'),
    password: z.string().min(8, 'Kata sandi minimal 8 karakter'),
    confirmPassword: z.string().min(8, 'Konfirmasi kata sandi wajib diisi'),
    educatorType: z.enum(['teacher', 'lecturer', 'instructor']),
    institutionName: z.string().min(2, 'Nama sekolah / kampus / lembaga wajib diisi'),
    acceptTerms: z.boolean().refine((v) => v === true, 'Anda wajib menyetujui ketentuan penggunaan EduDoc AI'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Konfirmasi kata sandi tidak cocok',
    path: ['confirmPassword'],
  });
type RegisterForm = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    mode: 'onChange',
    defaultValues: { educatorType: 'teacher', acceptTerms: true },
  });

  const watchedPassword = watch('password', '');

  const onSubmit = async (data: RegisterForm) => {
    setFormError('');
    try {
      await authService.registerWithEmail({
        email: data.email,
        password: data.password,
        displayName: data.displayName,
        educatorType: data.educatorType,
        institutionName: data.institutionName,
      });
      toast.success('Akun berhasil dibuat! Silakan cek email untuk verifikasi akun.');
      navigate('/verify-email', { replace: true });
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      setFormError(msg);
      toast.error(msg);
    }
  };

  const handleGoogle = async () => {
    setFormError('');
    setGoogleLoading(true);
    try {
      await authService.loginWithGoogle();
      toast.success('Berhasil masuk dengan akun Google.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      setFormError(msg);
      toast.error(msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Buat Akun Pendidik"
      description="Mulai menyusun dokumen pembelajaran profesional dengan struktur terstandar dan asisten AI."
      footer={
        <p>
          Sudah memiliki akun?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Masuk di sini
          </Link>
        </p>
      }
    >
      <div className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
          <FormField>
            <Label htmlFor="displayName">Nama Lengkap & Gelar</Label>
            <Input id="displayName" placeholder="Contoh: Rina Kartika, S.Pd., M.Pd." {...register('displayName')} />
            <FormError message={errors.displayName?.message} />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField>
              <Label htmlFor="educatorType">Profesi Pendidik</Label>
              <Select id="educatorType" {...register('educatorType')}>
                <option value="teacher">Guru (SD/SMP/SMA/SMK)</option>
                <option value="lecturer">Dosen Perguruan Tinggi</option>
                <option value="instructor">Instruktur / Tutor</option>
              </Select>
            </FormField>

            <FormField>
              <Label htmlFor="institutionName">Satuan Pendidikan</Label>
              <Input id="institutionName" placeholder="SMAN 1 Bandung" {...register('institutionName')} />
              <FormError message={errors.institutionName?.message} />
            </FormField>
          </div>

          <FormField>
            <Label htmlFor="email">Alamat Email</Label>
            <Input id="email" type="email" autoComplete="email" placeholder="nama@sekolah.sch.id" {...register('email')} />
            <FormError message={errors.email?.message} />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField>
              <Label htmlFor="password">Kata Sandi</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Min. 8 karakter"
                  className="pr-9"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
              <FormError message={errors.password?.message} />
            </FormField>

            <FormField>
              <Label htmlFor="confirmPassword">Ulangi Kata Sandi</Label>
              <Input
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Ulangi sandi"
                {...register('confirmPassword')}
              />
              <FormError message={errors.confirmPassword?.message} />
            </FormField>
          </div>

          <PasswordStrengthMeter password={watchedPassword} />

          <div className="space-y-1 pt-1">
            <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 h-3.5 w-3.5 rounded border-input accent-primary"
                {...register('acceptTerms')}
              />
              <span>
                Saya menyetujui kebijakan privasi data pendidik dan memahami bahwa dokumen AI adalah draft yang perlu ditinjau guru.
              </span>
            </label>
            <FormError message={errors.acceptTerms?.message} />
          </div>

          <Button type="submit" variant="ai" className="w-full" size="lg" loading={isSubmitting}>
            {!isSubmitting && <UserPlus className="h-4 w-4" />}
            {isSubmitting ? 'Membuat akun...' : 'Daftar Akun Gratis'}
          </Button>
        </form>

        {isFirebaseConfigured && (
          <>
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
                <span className="bg-card px-2.5 text-muted-foreground">atau</span>
              </div>
            </div>

            <Button type="button" variant="outline" className="w-full" onClick={handleGoogle} loading={googleLoading}>
              Daftar Cepat dengan Google
            </Button>
          </>
        )}
      </div>
    </AuthLayout>
  );
}
