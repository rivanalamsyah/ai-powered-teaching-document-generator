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
  User,
} from 'lucide-react';
import type { CurriculumCode, EducationLevelCode, ExportFormat, SupportedLanguage } from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore, type ThemeMode } from '@/stores/uiStore';
import { authService, formatFirebaseAuthError } from '@/services/authService';
import { PageHeader } from '@/components/common/CommonUI';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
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

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ProfileFormValues>({
    defaultValues: {
      displayName: userRecord?.displayName || firebaseUser?.displayName || '',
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
    handleSubmit: handleSubmitPwd,
    reset: resetPwd,
    formState: { errors: pwdErrors, isSubmitting: changingPwd },
  } = useForm<ChangePasswordForm>({ resolver: zodResolver(changePasswordSchema) });

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    setUploadingPhoto(true);
    try {
      const url = await authService.uploadProfilePhoto(firebaseUser.uid, file);
      if (userRecord) {
        setUserRecord({ ...userRecord, photoURL: url });
      }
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
      if (userRecord) {
        setUserRecord({ ...userRecord, displayName: values.displayName });
      }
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
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Profil Pendidik & Pengaturan Akun"
        description="Kelola foto profil, identitas dokumen, preferensi aplikasi, keamanan kata sandi, dan status akun Anda."
      />

      {/* Profile Photo & Account Status Card */}
      <Card>
        <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              {photoURL ? (
                <img
                  src={photoURL}
                  alt="Foto Profil"
                  className="h-16 w-16 rounded-full object-cover border-2 border-primary/20"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary text-primary">
                  <User className="h-7 w-7" />
                </div>
              )}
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
                title="Ubah Foto Profil"
              >
                {uploadingPhoto ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
              </button>
            </div>

            <div>
              <p className="text-base font-semibold text-foreground">
                {userRecord?.displayName || firebaseUser?.displayName || 'Pendidik'}
              </p>
              <p className="text-xs text-muted-foreground">{firebaseUser?.email}</p>
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <Badge variant="secondary" className="uppercase">
                  <ShieldCheck className="h-3 w-3 mr-1" />
                  Role: {userRecord?.role || 'user'}
                </Badge>
                {firebaseUser?.emailVerified ? (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Email Terverifikasi
                  </Badge>
                ) : (
                  <Badge variant="warning">
                    <MailWarning className="h-3 w-3 mr-1" />
                    Belum Verifikasi Email
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {!firebaseUser?.emailVerified && (
            <Button size="sm" variant="outline" onClick={handleResendVerification} disabled={sendingVerify}>
              {sendingVerify && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Kirim Email Verifikasi
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Profile & Account Preferences Form */}
      <form onSubmit={handleSubmit(onSubmitProfile)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Identitas Pendidik & Institusi</CardTitle>
            <CardDescription>Informasi resmi untuk kop dokumen, Modul Ajar, RPP, dan tanda tangan.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="displayName">Nama Lengkap & Gelar</Label>
              <Input id="displayName" {...register('displayName')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nipNuptk">NIP / NUPTK / NIDN (Opsional)</Label>
              <Input id="nipNuptk" placeholder="198801012015011001" {...register('nipNuptk')} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="institutionName">Nama Satuan Pendidikan / Kampus / Lembaga</Label>
              <Input id="institutionName" placeholder="Contoh: SMA Negeri 1 Jakarta" {...register('institutionName')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="educationLevelCode">Jenjang Utama</Label>
              <Select id="educationLevelCode" {...register('educationLevelCode')}>
                <option value="sd">SD / MI</option>
                <option value="smp">SMP / MTs</option>
                <option value="sma">SMA / MA</option>
                <option value="smk">SMK / MAK</option>
                <option value="pt">Perguruan Tinggi</option>
                <option value="kursus">Lembaga Kursus / Pelatihan</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="curriculumPreference">Kurikulum Default</Label>
              <Select id="curriculumPreference" {...register('curriculumPreference')}>
                <option value="kurikulum_merdeka">Kurikulum Merdeka</option>
                <option value="kurikulum_2013">Kurikulum 2013 (K13)</option>
                <option value="obe_pt">OBE Perguruan Tinggi</option>
                <option value="cambridge">Cambridge / Internasional</option>
                <option value="custom">Kustom</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="signatureName">Nama pada Tanda Tangan</Label>
              <Input id="signatureName" {...register('signatureName')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="signatureTitle">Jabatan pada Tanda Tangan</Label>
              <Input id="signatureTitle" placeholder="Guru Mata Pelajaran" {...register('signatureTitle')} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="city">Kota / Kabupaten</Label>
              <Input id="city" placeholder="Contoh: Bandung" {...register('city')} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Preferensi Aplikasi & Ekspor</CardTitle>
            <CardDescription>Sesuaikan tampilan, bahasa, dan format dokumen standar Anda.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="theme">Tema Tampilan</Label>
              <Select id="theme" {...register('theme')}>
                <option value="light">Mode Terang (Light)</option>
                <option value="dark">Mode Gelap (Dark)</option>
                <option value="system">Ikuti Sistem</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="language">Bahasa Utama</Label>
              <Select id="language" {...register('language')}>
                <option value="id">Bahasa Indonesia</option>
                <option value="en">English</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="defaultExportFormat">Format Ekspor Default</Label>
              <Select id="defaultExportFormat" {...register('defaultExportFormat')}>
                <option value="docx">Microsoft Word (.docx)</option>
                <option value="pdf">PDF (.pdf)</option>
                <option value="xlsx">Microsoft Excel (.xlsx)</option>
                <option value="pptx">PowerPoint (.pptx)</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="autoSaveIntervalSec">Interval Auto-Save Editor (detik)</Label>
              <Input id="autoSaveIntervalSec" type="number" min={10} max={300} {...register('autoSaveIntervalSec')} />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Simpan Perubahan Profil
          </Button>
        </div>
      </form>

      {/* Change Password Card */}
      {hasPasswordProvider && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-primary" />
              Ubah Kata Sandi
            </CardTitle>
            <CardDescription>Perbarui kata sandi Anda secara berkala untuk menjaga keamanan akun.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitPwd(onSubmitPassword)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="currentPassword">Kata Sandi Saat Ini</Label>
                <Input id="currentPassword" type="password" {...registerPwd('currentPassword')} />
                {pwdErrors.currentPassword && (
                  <p className="text-xs text-destructive">{pwdErrors.currentPassword.message}</p>
                )}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="newPassword">Kata Sandi Baru</Label>
                  <Input id="newPassword" type="password" placeholder="Minimal 8 karakter" {...registerPwd('newPassword')} />
                  {pwdErrors.newPassword && (
                    <p className="text-xs text-destructive">{pwdErrors.newPassword.message}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="confirmNewPassword">Konfirmasi Kata Sandi Baru</Label>
                  <Input id="confirmNewPassword" type="password" {...registerPwd('confirmNewPassword')} />
                  {pwdErrors.confirmNewPassword && (
                    <p className="text-xs text-destructive">{pwdErrors.confirmNewPassword.message}</p>
                  )}
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="submit" variant="outline" disabled={changingPwd}>
                  {changingPwd ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                  Perbarui Kata Sandi
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Danger Zone: Delete Account */}
      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="text-destructive flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Zona Berbahaya — Hapus Akun
          </CardTitle>
          <CardDescription>
            Menghapus akun akan menghapus permanen seluruh dokumen pembelajaran, versi, referensi, dan profil Anda dari Firestore & Firebase Storage. Tindakan ini tidak dapat dibatalkan.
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
              Seluruh data dokumen, file ekspor, dan profil Anda akan dihapus permanen. Ketik <strong>HAPUS AKUN</strong> untuk melanjutkan.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {hasPasswordProvider && (
              <div className="space-y-1.5">
                <Label>Kata Sandi Saat Ini (Verifikasi Keamanan)</Label>
                <Input
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Masukkan kata sandi Anda"
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Ketik HAPUS AKUN</Label>
              <Input
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="HAPUS AKUN"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deletingAccount}>
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAccount}
              disabled={deletingAccount || deleteConfirmText.trim().toUpperCase() !== 'HAPUS AKUN'}
            >
              {deletingAccount ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Ya, Hapus Akun Saya
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
