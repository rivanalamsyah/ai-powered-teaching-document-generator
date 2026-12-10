import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { AlertCircle, Eye, EyeOff, LogIn } from 'lucide-react';
import { authService, formatFirebaseAuthError } from '@/services/authService';
import { isFirebaseConfigured } from '@/config/firebase';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/button';
import { FormError, FormField, Input, Label } from '@/components/ui/input';

const loginSchema = z.object({
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter'),
});
type LoginForm = z.infer<typeof loginSchema>;

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.19 7.19 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
      />
    </svg>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/dashboard';
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data: LoginForm) => {
    setFormError('');
    try {
      await authService.loginWithEmail(data.email, data.password, rememberMe);
      toast.success('Selamat datang kembali di EduDoc AI');
      navigate(redirectTo, { replace: true });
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
      toast.success('Berhasil masuk dengan akun Google');
      navigate(redirectTo, { replace: true });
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
      title="Masuk ke Akun Anda"
      description="Lanjutkan penyusunan perangkat ajar, modul, asesmen, dan dokumen pembelajaran berbasis AI."
      footer={
        <p>
          Belum memiliki akun?{' '}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            Daftar gratis sekarang
          </Link>
        </p>
      }
    >
      <div className="space-y-5">
        {!isFirebaseConfigured && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
            <strong>Info Konfigurasi:</strong> Variabel <code>VITE_FIREBASE_*</code> belum diatur di{' '}
            <code>apps/web/.env.local</code>.
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField>
            <Label htmlFor="email">Alamat Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="nama@sekolah.sch.id"
              aria-invalid={Boolean(errors.email)}
              {...register('email')}
            />
            <FormError message={errors.email?.message} />
          </FormField>

          <FormField>
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Kata Sandi</Label>
              <Link to="/forgot-password" className="text-xs font-medium text-primary hover:underline">
                Lupa kata sandi?
              </Link>
            </div>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
                className="pr-10"
                aria-invalid={Boolean(errors.password)}
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <FormError message={errors.password?.message} />
          </FormField>

          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-input accent-primary"
            />
            <span>Ingat sesi saya di perangkat ini</span>
          </label>

          <Button type="submit" variant="ai" className="w-full" size="lg" loading={isSubmitting}>
            {!isSubmitting && <LogIn className="h-4 w-4" />}
            {isSubmitting ? 'Memverifikasi...' : 'Masuk ke Workspace'}
          </Button>
        </form>

        {isFirebaseConfigured && (
          <>
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
                <span className="bg-card px-2.5 text-muted-foreground">atau lanjutkan dengan</span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full h-10"
              onClick={handleGoogle}
              loading={googleLoading}
            >
              {!googleLoading && <GoogleIcon />}
              Masuk dengan Google
            </Button>
          </>
        )}
      </div>
    </AuthLayout>
  );
}
