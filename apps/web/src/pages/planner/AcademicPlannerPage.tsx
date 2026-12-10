import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Calendar as CalendarIcon,
  CalendarRange,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  GanttChart,
  LayoutGrid,
  List,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { AcademicScheduleItem } from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { plannerService } from '@/services/plannerService';
import {
  ConfirmDialog,
  EmptyState,
  PageContainer,
  PageHeader,
} from '@/components/common/CommonUI';
import { Button, IconButton } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormField, Input, Label, Select, Textarea } from '@/components/ui/input';
import { Badge, Skeleton } from '@/components/ui/badge';
import { SegmentedControl } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type PlannerView = 'calendar' | 'monthly' | 'weekly' | 'table' | 'timeline';

interface EffectiveMonthRow {
  month: string;
  semester: 'Ganjil' | 'Genap';
  totalWeeks: number;
  nonEffectiveWeeks: number;
  verified: boolean;
}

const DEFAULT_EFFECTIVE_MONTHS: EffectiveMonthRow[] = [
  { month: 'Juli', semester: 'Ganjil', totalWeeks: 4, nonEffectiveWeeks: 1, verified: false },
  { month: 'Agustus', semester: 'Ganjil', totalWeeks: 4, nonEffectiveWeeks: 0, verified: false },
  { month: 'September', semester: 'Ganjil', totalWeeks: 4, nonEffectiveWeeks: 1, verified: false },
  { month: 'Oktober', semester: 'Ganjil', totalWeeks: 5, nonEffectiveWeeks: 0, verified: false },
  { month: 'November', semester: 'Ganjil', totalWeeks: 4, nonEffectiveWeeks: 0, verified: false },
  { month: 'Desember', semester: 'Ganjil', totalWeeks: 4, nonEffectiveWeeks: 3, verified: false },
  { month: 'Januari', semester: 'Genap', totalWeeks: 4, nonEffectiveWeeks: 1, verified: false },
  { month: 'Februari', semester: 'Genap', totalWeeks: 4, nonEffectiveWeeks: 0, verified: false },
  { month: 'Maret', semester: 'Genap', totalWeeks: 4, nonEffectiveWeeks: 1, verified: false },
  { month: 'April', semester: 'Genap', totalWeeks: 4, nonEffectiveWeeks: 1, verified: false },
  { month: 'Mei', semester: 'Genap', totalWeeks: 5, nonEffectiveWeeks: 1, verified: false },
  { month: 'Juni', semester: 'Genap', totalWeeks: 4, nonEffectiveWeeks: 3, verified: false },
];

const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const EVENT_COLORS: Record<AcademicScheduleItem['eventType'], string> = {
  pembelajaran: 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border border-blue-500/20',
  asesmen: 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border border-amber-500/20',
  libur: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border border-rose-500/20',
  proyek_p5: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20',
  jurnal: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20',
};

export function AcademicPlannerPage() {
  const uid = useAuthStore((s) => s.firebaseUser?.uid);
  const queryClient = useQueryClient();

  const [view, setView] = useState<PlannerView>('calendar');
  const [hoursPerWeek, setHoursPerWeek] = useState(4);
  const [months, setMonths] = useState<EffectiveMonthRow[]>(DEFAULT_EFFECTIVE_MONTHS);
  const [activeMonthDate, setActiveMonthDate] = useState(() => new Date());

  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AcademicScheduleItem | null>(null);
  const [form, setForm] = useState({
    academicYear: '2026/2027',
    semester: 'Ganjil' as 'Ganjil' | 'Genap',
    subject: '',
    gradeLevel: 'Kelas 10',
    title: '',
    eventType: 'pembelajaran' as AcademicScheduleItem['eventType'],
    date: new Date().toISOString().slice(0, 10),
    dayOfWeek: 'Senin',
    startTime: '07:30',
    endTime: '09:00',
    jpAllocation: 2,
    notes: '',
  });

  const { data: schedules = [], isLoading } = useQuery({
    queryKey: ['academicSchedules', uid],
    queryFn: () => plannerService.listSchedules(uid!),
    enabled: Boolean(uid),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      plannerService.createSchedule(uid!, {
        ...form,
        subject: form.subject.trim() || 'Umum',
        title: form.title.trim(),
        jpAllocation: Number(form.jpAllocation) || 2,
        isVerifiedByTeacher: true,
        status: 'planned',
      }),
    onSuccess: () => {
      toast.success('Agenda/jadwal berhasil disimpan ke Firestore.');
      setCreateOpen(false);
      setForm((prev) => ({ ...prev, title: '', notes: '' }));
      queryClient.invalidateQueries({ queryKey: ['academicSchedules', uid] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => plannerService.deleteSchedule(id),
    onSuccess: () => {
      toast.success('Jadwal dihapus.');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['academicSchedules', uid] });
    },
  });

  const totalEffectiveWeeks = useMemo(
    () => months.reduce((acc, m) => acc + Math.max(0, m.totalWeeks - m.nonEffectiveWeeks), 0),
    [months],
  );
  const totalJP = totalEffectiveWeeks * hoursPerWeek;

  const calendarDays = useMemo(() => {
    const y = activeMonthDate.getFullYear();
    const m = activeMonthDate.getMonth();
    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const cells: Array<{ dateStr: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < firstDay; i++) cells.push({ dateStr: null, dayNum: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ dateStr, dayNum: d });
    }
    return cells;
  }, [activeMonthDate]);

  return (
    <PageContainer>
      <PageHeader
        title="Academic Planner & Administrasi Mengajar"
        description="Kelola Prota, Promes, Kalender Pendidikan, Jadwal, Minggu Efektif, dan Agenda Asesmen dalam 5 tampilan terintegrasi."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild size="sm">
              <Link to="/generators/prota-promes">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                AI Prota & Promes
              </Link>
            </Button>
            <Button variant="outline" asChild size="sm">
              <Link to="/generators/academic-planner">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                AI Kalender & JP
              </Link>
            </Button>
            <Button variant="outline" asChild size="sm">
              <Link to="/generators/teaching-journal">Jurnal Mengajar</Link>
            </Button>
            <Button variant="ai" onClick={() => setCreateOpen(true)} size="sm">
              <Plus className="h-3.5 w-3.5" />
              Tambah Agenda
            </Button>
          </div>
        }
      />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SegmentedControl
          value={view}
          onChange={setView}
          options={[
            { value: 'calendar', label: 'Calendar', icon: <CalendarIcon className="h-3.5 w-3.5" /> },
            { value: 'monthly', label: 'Minggu Efektif', icon: <CalendarRange className="h-3.5 w-3.5" /> },
            { value: 'weekly', label: 'Weekly', icon: <LayoutGrid className="h-3.5 w-3.5" /> },
            { value: 'table', label: 'Table', icon: <List className="h-3.5 w-3.5" /> },
            { value: 'timeline', label: 'Timeline', icon: <GanttChart className="h-3.5 w-3.5" /> },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="secondary" className="font-mono">Minggu Efektif: {totalEffectiveWeeks} pekan</Badge>
          <Badge variant="default" className="font-mono">Total Alokasi: {totalJP} JP</Badge>
        </div>
      </div>

      {/* 1. Calendar View */}
      {view === 'calendar' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="capitalize">
                {activeMonthDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
              </CardTitle>
              <CardDescription className="text-xs">
                Kalender pendidikan, jadwal mengajar, asesmen, dan hari libur.
              </CardDescription>
            </div>
            <div className="flex items-center gap-1.5">
              <IconButton
                label="Bulan sebelumnya"
                variant="outline"
                className="h-8 w-8"
                onClick={() =>
                  setActiveMonthDate(new Date(activeMonthDate.getFullYear(), activeMonthDate.getMonth() - 1, 1))
                }
              >
                <ChevronLeft className="h-4 w-4" />
              </IconButton>
              <IconButton
                label="Bulan berikutnya"
                variant="outline"
                className="h-8 w-8"
                onClick={() =>
                  setActiveMonthDate(new Date(activeMonthDate.getFullYear(), activeMonthDate.getMonth() + 1, 1))
                }
              >
                <ChevronRight className="h-4 w-4" />
              </IconButton>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <div className="min-w-[540px]">
              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-muted-foreground mb-2">
                {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d) => (
                  <div key={d} className="py-1">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {calendarDays.map((cell, idx) => {
                  const dayEvents = cell.dateStr ? schedules.filter((s) => s.date === cell.dateStr) : [];
                  return (
                    <div
                      key={idx}
                      className={`min-h-[86px] rounded-xl border border-border/80 p-1.5 text-left ${
                        cell.dayNum ? 'bg-card' : 'bg-surface/50'
                      }`}
                    >
                      {cell.dayNum && (
                        <>
                          <p className="text-xs font-semibold text-foreground">{cell.dayNum}</p>
                          <div className="mt-1 space-y-1">
                            {dayEvents.map((ev) => (
                              <div
                                key={ev.id}
                                className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium truncate ${EVENT_COLORS[ev.eventType]}`}
                                title={`${ev.title} (${ev.startTime}-${ev.endTime})`}
                              >
                                {ev.title}
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 2. Monthly Effective Weeks View */}
      {view === 'monthly' && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle>Perhitungan Minggu Efektif & Alokasi Jam Pelajaran</CardTitle>
              <CardDescription className="text-xs">
                Edit jumlah pekan dan pekan tidak efektif secara langsung, lalu tandai verifikasi guru.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-xs whitespace-nowrap">JP / Minggu:</Label>
              <Input
                type="number"
                min={1}
                max={24}
                value={hoursPerWeek}
                onChange={(e) => setHoursPerWeek(Number(e.target.value) || 1)}
                className="w-20 h-8 text-xs"
              />
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-surface/80 border-y border-border text-muted-foreground">
                <tr>
                  <th className="p-3 text-left font-semibold">Bulan</th>
                  <th className="p-3 text-left font-semibold">Semester</th>
                  <th className="p-3 text-left font-semibold">Jumlah Pekan</th>
                  <th className="p-3 text-left font-semibold">Tidak Efektif</th>
                  <th className="p-3 text-left font-semibold">Minggu Efektif</th>
                  <th className="p-3 text-left font-semibold">Alokasi JP</th>
                  <th className="p-3 text-center font-semibold">Verifikasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/80">
                {months.map((row, idx) => {
                  const eff = Math.max(0, row.totalWeeks - row.nonEffectiveWeeks);
                  return (
                    <tr key={row.month} className="hover:bg-muted/30">
                      <td className="p-3 font-medium">{row.month}</td>
                      <td className="p-3">{row.semester}</td>
                      <td className="p-3">
                        <Input
                          type="number"
                          min={1}
                          max={6}
                          value={row.totalWeeks}
                          onChange={(e) =>
                            setMonths((prev) =>
                              prev.map((m, i) => (i === idx ? { ...m, totalWeeks: Number(e.target.value) } : m)),
                            )
                          }
                          className="w-16 h-7 text-xs"
                        />
                      </td>
                      <td className="p-3">
                        <Input
                          type="number"
                          min={0}
                          max={6}
                          value={row.nonEffectiveWeeks}
                          onChange={(e) =>
                            setMonths((prev) =>
                              prev.map((m, i) =>
                                i === idx ? { ...m, nonEffectiveWeeks: Number(e.target.value) } : m,
                              ),
                            )
                          }
                          className="w-16 h-7 text-xs"
                        />
                      </td>
                      <td className="p-3 font-semibold text-primary font-mono">{eff} pekan</td>
                      <td className="p-3 font-semibold font-mono">{eff * hoursPerWeek} JP</td>
                      <td className="p-3 text-center">
                        <IconButton
                          label={`Verifikasi bulan ${row.month}`}
                          variant={row.verified ? 'secondary' : 'ghost'}
                          className="h-8 w-8"
                          onClick={() =>
                            setMonths((prev) =>
                              prev.map((m, i) => (i === idx ? { ...m, verified: !m.verified } : m)),
                            )
                          }
                        >
                          <CheckCircle2
                            className={`h-4 w-4 ${row.verified ? 'text-emerald-600' : 'text-muted-foreground'}`}
                          />
                        </IconButton>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* 3. Weekly View */}
      {view === 'weekly' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DAYS.map((day) => {
            const dayItems = schedules.filter((s) => s.dayOfWeek === day);
            return (
              <Card key={day}>
                <CardHeader className="pb-2.5">
                  <CardTitle className="text-sm">{day}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {dayItems.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Belum ada jadwal di hari {day}.</p>
                  ) : (
                    dayItems.map((item) => (
                      <div key={item.id} className="rounded-xl border border-border bg-surface/60 p-3 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground">{item.title}</span>
                          <Badge variant="outline" className="font-mono">{item.jpAllocation} JP</Badge>
                        </div>
                        <p className="text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {item.startTime} – {item.endTime} • {item.subject} ({item.gradeLevel})
                        </p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* 4. Schedule Table */}
      {view === 'table' && (
        isLoading ? (
          <Skeleton className="h-44 w-full rounded-xl" />
        ) : schedules.length === 0 ? (
          <EmptyState
            icon={<CalendarIcon className="h-6 w-6" />}
            title="Belum ada agenda tersimpan"
            description="Tambahkan jadwal pembelajaran, tanggal asesmen, proyek P5, atau hari libur ke Firestore."
            action={<Button variant="ai" onClick={() => setCreateOpen(true)}>Tambah Agenda Pertama</Button>}
          />
        ) : (
          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface/80 border-b border-border text-xs text-muted-foreground">
                  <tr>
                    <th className="p-3.5 text-left font-semibold">Tanggal & Hari</th>
                    <th className="p-3.5 text-left font-semibold">Agenda / Materi</th>
                    <th className="p-3.5 text-left font-semibold">Mapel & Kelas</th>
                    <th className="p-3.5 text-left font-semibold">Jenis</th>
                    <th className="p-3.5 text-left font-semibold">JP</th>
                    <th className="p-3.5 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/80">
                  {schedules.map((s) => (
                    <tr key={s.id} className="hover:bg-muted/30">
                      <td className="p-3.5 text-xs">
                        <p className="font-medium font-mono">{s.date}</p>
                        <p className="text-muted-foreground">{s.dayOfWeek}, {s.startTime}–{s.endTime}</p>
                      </td>
                      <td className="p-3.5">
                        <p className="font-medium">{s.title}</p>
                        {s.notes && <p className="text-xs text-muted-foreground">{s.notes}</p>}
                      </td>
                      <td className="p-3.5 text-xs">{s.subject} • {s.gradeLevel}</td>
                      <td className="p-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${EVENT_COLORS[s.eventType]}`}>
                          {s.eventType}
                        </span>
                      </td>
                      <td className="p-3.5 text-xs font-semibold font-mono">{s.jpAllocation} JP</td>
                      <td className="p-3.5 text-right">
                        <IconButton label="Hapus agenda" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteTarget(s)}>
                          <Trash2 className="h-4 w-4" />
                        </IconButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )
      )}

      {/* 5. Timeline View */}
      {view === 'timeline' && (
        <Card>
          <CardHeader>
            <CardTitle>Timeline Pembelajaran & Asesmen</CardTitle>
            <CardDescription className="text-xs">Urutan kronologis agenda pembelajaran sepanjang semester.</CardDescription>
          </CardHeader>
          <CardContent>
            {schedules.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada agenda untuk ditampilkan pada timeline.</p>
            ) : (
              <div className="relative border-l-2 border-primary/30 ml-3 pl-6 space-y-5">
                {schedules.map((s) => (
                  <div key={s.id} className="relative">
                    <span className="absolute -left-[31px] top-1 h-3 w-3 rounded-full bg-primary ring-4 ring-background" />
                    <p className="text-xs font-semibold text-primary font-mono">
                      {s.date} ({s.dayOfWeek}) • {s.semester}
                    </p>
                    <p className="text-sm font-semibold text-foreground mt-0.5">{s.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {s.subject} ({s.gradeLevel}) • {s.jpAllocation} JP • {s.eventType}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add Agenda Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Tambah Agenda / Jadwal Pembelajaran</DialogTitle>
            <DialogDescription>Simpan agenda mengajar, asesmen, atau hari libur ke Firestore.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField className="sm:col-span-2">
              <Label>Judul Agenda / Materi *</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Contoh: Pertemuan 3 — Aplikasi SPLTV / PTS Ganjil" />
            </FormField>
            <FormField>
              <Label>Jenis Agenda</Label>
              <Select value={form.eventType} onChange={(e) => setForm({ ...form, eventType: e.target.value as AcademicScheduleItem['eventType'] })}>
                <option value="pembelajaran">Pembelajaran</option>
                <option value="asesmen">Asesmen / Ujian</option>
                <option value="proyek_p5">Proyek P5</option>
                <option value="jurnal">Jurnal Mengajar</option>
                <option value="libur">Hari Libur</option>
              </Select>
            </FormField>
            <FormField>
              <Label>Tanggal</Label>
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </FormField>
            <FormField>
              <Label>Hari</Label>
              <Select value={form.dayOfWeek} onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })}>
                {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
              </Select>
            </FormField>
            <FormField>
              <Label>Alokasi JP</Label>
              <Input type="number" min={0} max={12} value={form.jpAllocation} onChange={(e) => setForm({ ...form, jpAllocation: Number(e.target.value) })} />
            </FormField>
            <FormField>
              <Label>Mata Pelajaran</Label>
              <Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Matematika" />
            </FormField>
            <FormField>
              <Label>Kelas</Label>
              <Input value={form.gradeLevel} onChange={(e) => setForm({ ...form, gradeLevel: e.target.value })} placeholder="Kelas 10" />
            </FormField>
            <FormField className="sm:col-span-2">
              <Label>Catatan (Opsional)</Label>
              <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </FormField>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Batal</Button>
            <Button variant="ai" disabled={!form.title.trim()} loading={createMutation.isPending} onClick={() => createMutation.mutate()}>
              Simpan Agenda
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Agenda?"
        description={`Agenda "${deleteTarget?.title}" akan dihapus dari kalender Firestore Anda.`}
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </PageContainer>
  );
}
