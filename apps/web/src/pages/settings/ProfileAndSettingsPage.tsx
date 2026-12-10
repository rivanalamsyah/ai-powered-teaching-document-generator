import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  KeyRound,
  Loader2,
  MailWarning,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { CurriculumCode, EducationLevelCode, ExportFormat, SupportedLanguage } from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore, type ThemeMode } from '@/stores/uiStore';
import { authService, formatFirebaseAuthError } from '@/services/authService';
import { PasswordStrengthMeter } from '@/components/auth/PasswordStrengthMeter';
import { PageContainer, PageHeader } from '@/components/common/CommonUI';
import { Avatar } from '@/components/ui/avatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormError, FormField, Input, Label, Select } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface ProfileFormValues {
  displayName: string;
  institutionName: string;
  nipNuptk: string;
  educationLevelCode: EducationLevelCode;
  curriculumPreference: CurriculumCode;
  city: string;
  signatureName: string;
  signatureTitle: string;
  theme: ThemeMode;
  language: SupportedLanguage;
  defaultExportFormat: ExportFormat;
  autoSaveIntervalSec: number;
}

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(6, 'Kata sandi saat ini wajib diisi'),
    newPassword: z.string().min(8, 'Kata sandi baru minimal 8 karakter'),
    confirmNewPassword: z.string().min(8, 'Konfirmasi kata sandi wajib diisi'),
  })
  .refine((d) => d.newPassword === d.confirmNewPassword, {
    message: 'Konfirmasi kata sandi baru tidak cocok',
    path: ['confirmNewPassword'],
  });
type ChangePasswordForm = z.infer<typeof changePasswordSchema>;

export function ProfileAndSettingsPage() {
  const navigate = useNavigate();
  const {
    firebaseUser,
    userRecord,
    userProfile,
    userSettings,
    setUserProfile,
    setUserSettings,
    setUserRecord,
    clearSession,
  } = useAuthStore();
  const { theme, setTheme } = useUIStore();

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  const hasPasswordProvider = Boolean(
    firebaseUser?.providerData.some((p) => p.providerId === 'password'),
  );
  const photoURL = userRecord?.photoURL || firebaseUser?.photoURL || '';
  const displayName = userRecord?.displayName || firebaseUser?.displayName || 'Pendidik';

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ProfileFormValues>({
    defaultValues: {
      displayName,
      institutionName: userProfile?.institutionName || '',
      nipNuptk: userProfile?.nipNuptk || '',
      educationLevelCode: userProfile?.educationLevelCode || 'sma',
      curriculumPreference: userProfile?.curriculumPreference || 'kurikulum_merdeka',
      city: userProfile?.city || '',
      signatureName: userProfile?.signatureName || userRecord?.displayName || '',
      signatureTitle: userProfile?.signatureTitle || 'Guru Mata Pelajaran',
      theme: userSettings?.theme || theme,
      language: userSettings?.language || 'id',
      defaultExportFormat: userSettings?.defaultExportFormat || 'docx',
      autoSaveIntervalSec: userSettings?.autoSaveIntervalSec || 30,
    },
  });

  const {
    register: registerPwd,
    watch: watchPwd,
    handleSubmit: handleSubmitPwd,
    reset: resetPwd,
    formState: { errors: pwdErrors, isSubmitting: changingPwd },
  } = useForm<ChangePasswordForm>({ resolver: zodResolver(changePasswordSchema), mode: 'onChange' });

  const newPwdValue = watchPwd('newPassword', '');

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    setUploadingPhoto(true);
    try {
      const url = await authService.uploadProfilePhoto(firebaseUser.uid, file);
      if (userRecord) setUserRecord({ ...userRecord, photoURL: url });
      toast.success('Foto profil berhasil diperbarui!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengunggah foto profil.');
    } finally {
      setUploadingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleResendVerification = async () => {
    setSendingVerify(true);
    try {
      await authService.sendVerificationEmail();
      toast.success('Email verifikasi telah dikirim ulang.');
    } catch (err) {
      toast.error(formatFirebaseAuthError(err));
    } finally {
      setSendingVerify(false);
    }
  };

  const onSubmitProfile = async (values: ProfileFormValues) => {
    if (!firebaseUser) return;
    try {
      const [updatedProfile, updatedSettings] = await Promise.all([
        authService.updateUserProfile(firebaseUser.uid, {
          institutionName: values.institutionName,
          nipNuptk: values.nipNuptk,
          educationLevelCode: values.educationLevelCode,
          curriculumPreference: values.curriculumPreference,
          city: values.city,
          signatureName: values.signatureName,
          signatureTitle: values.signatureTitle,
        }),
        authService.updateUserSettings(firebaseUser.uid, {
          theme: values.theme,
          language: values.language,
          defaultExportFormat: values.defaultExportFormat,
          autoSaveIntervalSec: Number(values.autoSaveIntervalSec),
        }),
        authService.completeOnboarding(firebaseUser.uid, values.displayName),
      ]);
      setUserProfile(updatedProfile);
      setUserSettings(updatedSettings);
      if (userRecord) setUserRecord({ ...userRecord, displayName: values.displayName });
      setTheme(values.theme);
      toast.success('Profil pendidik dan pengaturan akun berhasil disimpan.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    }
  };

  const onSubmitPassword = async (data: ChangePasswordForm) => {
    try {
      await authService.changePassword(data.currentPassword, data.newPassword);
      resetPwd();
      toast.success('Kata sandi berhasil diubah.');
    } catch (err) {
      toast.error(formatFirebaseAuthError(err));
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'HAPUS AKUN') {
      toast.error('Ketik "HAPUS AKUN" untuk mengonfirmasi.');
      return;
    }
    setDeletingAccount(true);
    try {
      await authService.deleteAccount(deleteConfirmText, deletePassword || undefined);
      clearSession();
      toast.success('Akun dan seluruh data Anda telah dihapus secara permanen.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(formatFirebaseAuthError(err));
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <PageContainer maxWidth="4xl">
      <PageHeader
        title="Profil Pendidik & Pengaturan Akun"
        description="Kelola foto profil, identitas resmi dokumen, preferensi workspace, keamanan kata sandi, dan status akun Anda."
      />

      {/* Profile Header Card */}
      <Card>
        <CardContent className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Avatar src={photoURL} name={displayName} size="xl" />
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handlePhotoUpload}
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                disabled={uploadingPhoto}
                className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 cursor-pointer"
                aria-label="Ubah Foto Profil"
              >
                {uploadingPhoto ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
              </button>
            </div>

            <div className="min-w-0">
              <p className="font-display text-base font-bold text-foreground truncate">{displayName}</p>
              <p className="text-xs text-muted-foreground truncate">{firebaseUser?.email}</p>
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <Badge variant="secondary" className="uppercase">
                  <ShieldCheck className="h-3 w-3" />
                  Role: {userRecord?.role || 'user'}
                </Badge>
                {firebaseUser?.emailVerified ? (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3 w-3" />
                    Email Terverifikasi
                  </Badge>
                ) : (
                  <Badge variant="warning">
                    <MailWarning className="h-3 w-3" />
                    Belum Verifikasi Email
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {!firebaseUser?.emailVerified && (
            <Button size="sm" variant="outline" onClick={handleResendVerification} loading={sendingVerify}>
              Kirim Email Verifikasi
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Profile & Preferences Form */}
      <form onSubmit={handleSubmit(onSubmitProfile)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Identitas Pendidik & Institusi</CardTitle>
            <CardDescription className="text-xs">
              Digunakan otomatis pada kop dokumen, Modul Ajar, RPP, dan blok tanda tangan ekspor.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField>
              <Label htmlFor="displayName">Nama Lengkap & Gelar</Label>
              <Input id="displayName" {...register('displayName')} />
            </FormField>
            <FormField>
              <Label htmlFor="nipNuptk">NIP / NUPTK / NIDN (Opsional)</Label>
              <Input id="nipNuptk" placeholder="198801012015011001" {...register('nipNuptk')} />
            </FormField>
            <FormField className="sm:col-span-2">
              <Label htmlFor="institutionName">Nama Satuan Pendidikan / Kampus</Label>
              <Input id="institutionName" placeholder="Contoh: SMA Negeri 1 Jakarta" {...register('institutionName')} />
            </FormField>
            <FormField>
              <Label htmlFor="educationLevelCode">Jenjang Utama</Label>
              <Select id="educationLevelCode" {...register('educationLevelCode')}>
                <option value="sd">SD / MI</option>
                <option value="smp">SMP / MTs</option>
                <option value="sma">SMA / MA</option>
                <option value="smk">SMK / MAK</option>
                <option value="pt">Perguruan Tinggi</option>
                <option value="kursus">Lembaga Kursus / Pelatihan</option>
              </Select>
            </FormField>
            <FormField>
              <Label htmlFor="curriculumPreference">Kurikulum Default</Label>
              <Select id="curriculumPreference" {...register('curriculumPreference')}>
                <option value="kurikulum_merdeka">Kurikulum Merdeka</option>
                <option value="kurikulum_2013">Kurikulum 2013 (K13)</option>
                <option value="obe_pt">OBE Perguruan Tinggi</option>
                <option value="cambridge">Cambridge / Internasional</option>
                <option value="custom">Kustom</option>
              </Select>
            </FormField>
            <FormField>
              <Label htmlFor="signatureName">Nama pada Tanda Tangan</Label>
              <Input id="signatureName" {...register('signatureName')} />
            </FormField>
            <FormField>
              <Label htmlFor="signatureTitle">Jabatan pada Tanda Tangan</Label>
              <Input id="signatureTitle" placeholder="Guru Mata Pelajaran" {...register('signatureTitle')} />
            </FormField>
            <FormField className="sm:col-span-2">
              <Label htmlFor="city">Kota / Kabupaten</Label>
              <Input id="city" placeholder="Contoh: Bandung" {...register('city')} />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Preferensi Workspace & Ekspor</CardTitle>
            <CardDescription className="text-xs">Sesuaikan tema, bahasa, dan perilaku editor Anda.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField>
              <Label htmlFor="theme">Tema Tampilan</Label>
              <Select id="theme" {...register('theme')}>
                <option value="light">Mode Terang (Light)</option>
                <option value="dark">Mode Gelap (Dark)</option>
                <option value="system">Ikuti Sistem</option>
              </Select>
            </FormField>
            <FormField>
              <Label htmlFor="language">Bahasa Utama</Label>
              <Select id="language" {...register('language')}>
                <option value="id">Bahasa Indonesia</option>
                <option value="en">English</option>
              </Select>
            </FormField>
            <FormField>
              <Label htmlFor="defaultExportFormat">Format Ekspor Default</Label>
              <Select id="defaultExportFormat" {...register('defaultExportFormat')}>
                <option value="docx">Microsoft Word (.docx)</option>
                <option value="pdf">PDF (.pdf)</option>
                <option value="xlsx">Microsoft Excel (.xlsx)</option>
                <option value="pptx">PowerPoint (.pptx)</option>
              </Select>
            </FormField>
            <FormField>
              <Label htmlFor="autoSaveIntervalSec">Interval Auto-Save Editor (detik)</Label>
              <Input id="autoSaveIntervalSec" type="number" min={10} max={300} {...register('autoSaveIntervalSec')} />
            </FormField>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" variant="ai" loading={isSubmitting}>
            {!isSubmitting && <Save className="h-4 w-4" />}
            Simpan Perubahan Profil
          </Button>
        </div>
      </form>

      {/* Change Password */}
      {hasPasswordProvider && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-primary" />
              Ubah Kata Sandi
            </CardTitle>
            <CardDescription className="text-xs">Perbarui kata sandi Anda secara berkala untuk menjaga keamanan akun.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitPwd(onSubmitPassword)} className="space-y-4">
              <FormField>
                <Label htmlFor="currentPassword">Kata Sandi Saat Ini</Label>
                <Input id="currentPassword" type="password" {...registerPwd('currentPassword')} />
                <FormError message={pwdErrors.currentPassword?.message} />
              </FormField>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField>
                  <Label htmlFor="newPassword">Kata Sandi Baru</Label>
                  <Input id="newPassword" type="password" placeholder="Minimal 8 karakter" {...registerPwd('newPassword')} />
                  <FormError message={pwdErrors.newPassword?.message} />
                </FormField>
                <FormField>
                  <Label htmlFor="confirmNewPassword">Konfirmasi Kata Sandi Baru</Label>
                  <Input id="confirmNewPassword" type="password" {...registerPwd('confirmNewPassword')} />
                  <FormError message={pwdErrors.confirmNewPassword?.message} />
                </FormField>
              </div>
              <PasswordStrengthMeter password={newPwdValue} />
              <div className="flex justify-end">
                <Button type="submit" variant="outline" loading={changingPwd}>
                  {!changingPwd && <KeyRound className="h-4 w-4" />}
                  Perbarui Kata Sandi
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Danger Zone */}
      <Card className="border-destructive/35 bg-destructive/3">
        <CardHeader>
          <CardTitle className="text-destructive flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Zona Berbahaya — Hapus Akun
          </CardTitle>
          <CardDescription className="text-xs">
            Menghapus akun akan menghapus permanen seluruh dokumen pembelajaran, versi, referensi, dan profil Anda. Tindakan ini tidak dapat dibatalkan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
            <Trash2 className="h-4 w-4" />
            Hapus Akun Permanen
          </Button>
        </CardContent>
      </Card>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive">Konfirmasi Penghapusan Akun</DialogTitle>
            <DialogDescription>
              Seluruh data dokumen dan profil Anda akan dihapus permanen. Ketik <strong>HAPUS AKUN</strong> untuk melanjutkan.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {hasPasswordProvider && (
              <FormField>
                <Label>Kata Sandi Saat Ini (Verifikasi Keamanan)</Label>
                <Input
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Masukkan kata sandi Anda"
                />
              </FormField>
            )}
            <FormField>
              <Label>Ketik HAPUS AKUN</Label>
              <Input
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="HAPUS AKUN"
              />
            </FormField>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deletingAccount}>
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAccount}
              loading={deletingAccount}
              disabled={deleteConfirmText.trim().toUpperCase() !== 'HAPUS AKUN'}
            >
              Ya, Hapus Akun Saya
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
