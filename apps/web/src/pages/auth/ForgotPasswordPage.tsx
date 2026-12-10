import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { ArrowLeft, Mail } from 'lucide-react';
import { authService, formatFirebaseAuthError } from '@/services/authService';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { SuccessState } from '@/components/common/CommonUI';
import { Button } from '@/components/ui/button';
import { FormError, FormField, Input, Label } from '@/components/ui/input';

const forgotSchema = z.object({
  email: z.string().email('Masukkan alamat email yang valid'),
});
type ForgotForm = z.infer<typeof forgotSchema>;

export function ForgotPasswordPage() {
  const [sentEmail, setSentEmail] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotForm>({ resolver: zodResolver(forgotSchema) });

  const onSubmit = async (data: ForgotForm) => {
    try {
      await authService.sendPasswordReset(data.email);
      setSentEmail(data.email);
      toast.success('Tautan reset kata sandi telah dikirim ke email Anda.');
    } catch (err) {
      toast.error(formatFirebaseAuthError(err));
    }
  };

  return (
    <AuthLayout
      title="Pemulihan Kata Sandi"
      description="Masukkan email akun EduDoc AI Anda untuk menerima tautan pengaturan ulang kata sandi."
      footer={
        <Link to="/login" className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Halaman Masuk
        </Link>
      }
    >
      {sentEmail ? (
        <SuccessState
          title="Email Pemulihan Terkirim"
          description={`Kami telah mengirimkan instruksi reset kata sandi ke ${sentEmail}. Periksa kotak masuk atau folder spam Anda.`}
          action={
            <Button asChild variant="outline" className="w-full">
              <Link to="/login">Kembali ke Halaman Masuk</Link>
            </Button>
          }
        />
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField>
            <Label htmlFor="email">Alamat Email Terdaftar</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="nama@sekolah.sch.id"
              {...register('email')}
            />
            <FormError message={errors.email?.message} />
          </FormField>
          <Button type="submit" variant="ai" className="w-full" size="lg" loading={isSubmitting}>
            {!isSubmitting && <Mail className="h-4 w-4" />}
            Kirim Tautan Reset
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
