import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Loader2, Save } from 'lucide-react';
import type { CurriculumCode, EducationLevelCode, ExportFormat, SupportedLanguage } from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore, type ThemeMode } from '@/stores/uiStore';
import { authService } from '@/services/authService';
import { PageHeader } from '@/components/common/CommonUI';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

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

export function ProfileAndSettingsPage() {
  const { firebaseUser, userRecord, userProfile, userSettings, setUserProfile, setUserSettings } = useAuthStore();
  const { theme, setTheme } = useUIStore();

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

  const onSubmit = async (values: ProfileFormValues) => {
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
      setTheme(values.theme);
      toast.success('Profil pendidik dan pengaturan akun berhasil disimpan.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    }
  };

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Profil Pendidik & Pengaturan Akun"
        description="Identitas di bawah ini akan otomatis digunakan sebagai header/cover dokumen pembelajaran Anda."
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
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
            Simpan Perubahan
          </Button>
        </div>
      </form>
    </div>
  );
}
