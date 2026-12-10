import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { BookOpenCheck, Loader2, UserPlus } from 'lucide-react';
import { authService } from '@/services/authService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';

const registerSchema = z.object({
  displayName: z.string().min(3, 'Nama lengkap minimal 3 karakter'),
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter'),
  role: z.enum(['teacher', 'lecturer', 'instructor']),
  institutionName: z.string().min(2, 'Nama sekolah / kampus / lembaga wajib diisi'),
});
type RegisterForm = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'teacher' },
  });

  const onSubmit = async (data: RegisterForm) => {
    try {
      await authService.registerWithEmail(data);
      toast.success('Akun berhasil dibuat! Selamat datang di EduDoc AI.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mendaftar. Coba lagi.');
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
          <CardTitle className="text-2xl">Daftar Akun Pendidik</CardTitle>
          <CardDescription>
            Mulai buat dokumen pembelajaran otomatis dengan struktur profesional.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="displayName">Nama Lengkap & Gelar</Label>
              <Input id="displayName" placeholder="Contoh: Rina Kartika, S.Pd., M.Pd." {...register('displayName')} />
              {errors.displayName && <p className="text-xs text-destructive">{errors.displayName.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="role">Peran Pendidik</Label>
              <Select id="role" {...register('role')}>
                <option value="teacher">Guru (SD / SMP / SMA / SMK)</option>
                <option value="lecturer">Dosen / Tenaga Pendidik Perguruan Tinggi</option>
                <option value="instructor">Instruktur / Tutor / Lembaga Kursus</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="institutionName">Satuan Pendidikan / Institusi</Label>
              <Input id="institutionName" placeholder="Contoh: SMAN 1 Bandung" {...register('institutionName')} />
              {errors.institutionName && <p className="text-xs text-destructive">{errors.institutionName.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Alamat Email</Label>
              <Input id="email" type="email" placeholder="nama@sekolah.sch.id" {...register('email')} />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Kata Sandi</Label>
              <Input id="password" type="password" placeholder="Minimal 8 karakter" {...register('password')} />
              {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
              {isSubmitting ? 'Membuat akun...' : 'Daftar Sekarang'}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground pt-4">
            Sudah punya akun?{' '}
            <Link to="/login" className="font-medium text-primary hover:underline">
              Masuk di sini
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
