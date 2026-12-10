import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { authService } from '@/services/authService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';

const forgotSchema = z.object({
  email: z.string().email('Masukkan alamat email yang valid'),
});
type ForgotForm = z.infer<typeof forgotSchema>;

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotForm>({ resolver: zodResolver(forgotSchema) });

  const onSubmit = async (data: ForgotForm) => {
    try {
      await authService.sendPasswordReset(data.email);
      setSent(true);
      toast.success('Tautan reset kata sandi telah dikirim ke email Anda.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengirim email reset.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Reset Kata Sandi</CardTitle>
          <CardDescription>
            Masukkan email akun EduDoc AI Anda untuk menerima tautan pemulihan kata sandi.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="text-center py-4 space-y-3">
              <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
              <p className="text-sm text-foreground font-medium">Email pemulihan telah dikirim!</p>
              <p className="text-xs text-muted-foreground">
                Silakan periksa kotak masuk atau folder spam email Anda.
              </p>
              <Button asChild variant="outline" className="w-full mt-2">
                <Link to="/login">Kembali ke Halaman Masuk</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Alamat Email</Label>
                <Input id="email" type="email" placeholder="nama@sekolah.sch.id" {...register('email')} />
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
              </div>
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                Kirim Tautan Reset
              </Button>
              <div className="text-center pt-2">
                <Link to="/login" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Kembali ke Masuk
                </Link>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
