import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { BookOpenCheck, Loader2, LogIn, Sparkles } from 'lucide-react';
import { authService } from '@/services/authService';
import { isFirebaseConfigured } from '@/config/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';

const loginSchema = z.object({
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter'),
});
type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/dashboard';
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data: LoginForm) => {
    try {
      await authService.loginWithEmail(data.email, data.password);
      toast.success('Berhasil masuk ke EduDoc AI');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal masuk. Periksa email dan kata sandi Anda.');
    }
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    try {
      await authService.loginWithGoogle();
      toast.success('Berhasil masuk dengan akun Google');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal masuk dengan Google.');
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 p-12 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
            <BookOpenCheck className="h-6 w-6" />
          </div>
          <span className="text-xl font-bold tracking-tight">EduDoc AI</span>
        </div>
        <div className="space-y-6 max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
            <Sparkles className="h-3.5 w-3.5" />
            Didukung Google Gemini AI
          </div>
          <h1 className="text-4xl font-bold leading-tight">
            Buat Modul Ajar, RPP, LKPD & Asesmen dalam Hitungan Menit.
          </h1>
          <p className="text-blue-100 leading-relaxed">
            Platform otomatisasi dokumen pembelajaran terstruktur untuk Guru SD, SMP, SMA, SMK, Dosen, dan Instruktur di Indonesia. Ekspor siap pakai ke DOCX, PDF, XLSX, dan PPTX.
          </p>
        </div>
        <p className="text-xs text-blue-200">© {new Date().getFullYear()} EduDoc AI — AI Teaching Document Generator</p>
      </div>

      {/* Right Login Card */}
      <div className="flex items-center justify-center p-6">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1">
            <div className="flex items-center gap-2 lg:hidden mb-2 text-primary">
              <BookOpenCheck className="h-6 w-6" />
              <span className="font-bold text-lg">EduDoc AI</span>
            </div>
            <CardTitle className="text-2xl">Masuk ke Akun Anda</CardTitle>
            <CardDescription>
              Kelola seluruh perangkat ajar dan dokumen pembelajaran berbasis AI Anda.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isFirebaseConfigured && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 p-3 text-xs text-amber-900 dark:text-amber-200">
                <strong>Info Konfigurasi:</strong> Variabel <code>VITE_FIREBASE_*</code> belum diatur di{' '}
                <code>apps/web/.env.local</code>. Salin dari <code>.env.example</code> atau aktifkan Firebase Emulator Suite.
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Alamat Email</Label>
                <Input id="email" type="email" placeholder="nama@sekolah.sch.id" {...register('email')} />
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Kata Sandi</Label>
                  <Link to="/forgot-password" className="text-xs text-primary hover:underline">
                    Lupa kata sandi?
                  </Link>
                </div>
                <Input id="password" type="password" placeholder="••••••••" {...register('password')} />
                {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                {isSubmitting ? 'Memproses...' : 'Masuk'}
              </Button>
            </form>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">atau</span>
              </div>
            </div>

            <Button variant="outline" className="w-full" onClick={handleGoogle} disabled={googleLoading}>
              {googleLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              Lanjutkan dengan Google
            </Button>

            <p className="text-center text-sm text-muted-foreground pt-2">
              Belum memiliki akun?{' '}
              <Link to="/register" className="font-medium text-primary hover:underline">
                Daftar gratis
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
