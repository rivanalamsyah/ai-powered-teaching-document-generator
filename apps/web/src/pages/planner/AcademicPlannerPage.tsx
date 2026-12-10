import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Calendar as CalendarIcon,
  CalendarRange,
  CheckCircle2,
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
import { ConfirmDialog, EmptyState, PageHeader } from '@/components/common/CommonUI';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Badge, Skeleton } from '@/components/ui/badge';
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
  pembelajaran: 'bg-blue-500/15 text-blue-700 dark:text-blue-300',
  asesmen: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  libur: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
  proyek_p5: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  jurnal: 'bg-purple-500/15 text-purple-700 dark:text-purple-300',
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

  // Calendar grid helper
  const calendarDays = useMemo(() => {
    const y = activeMonthDate.getFullYear();
    const m = activeMonthDate.getMonth();
    const firstDay = new Date(y, m, 1).getDay(); // 0=Sun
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
    <div>
      <PageHeader
        title="AI Academic Planner & Administrasi Mengajar"
        description="Kelola Prota, Promes, Kalender Pendidikan, Jadwal, Distribusi Materi, dan Agenda Asesmen dalam 5 tampilan terintegrasi."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild size="sm">
              <Link to="/generators/prota-promes">
                <Sparkles className="h-4 w-4" />
                AI Prota & Promes
              </Link>
            </Button>
            <Button variant="outline" asChild size="sm">
              <Link to="/generators/academic-planner">
                <Sparkles className="h-4 w-4" />
                AI Kalender & JP
              </Link>
            </Button>
            <Button variant="outline" asChild size="sm">
              <Link to="/generators/teaching-journal">Jurnal Mengajar</Link>
            </Button>
            <Button onClick={() => setCreateOpen(true)} size="sm">
              <Plus className="h-4 w-4" />
              Tambah Agenda
            </Button>
          </div>
        }
      />

      {/* View Switcher & Summary Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'calendar', label: 'Calendar View', icon: CalendarIcon },
            { id: 'monthly', label: 'Monthly (Minggu Efektif)', icon: CalendarRange },
            { id: 'weekly', label: 'Weekly View', icon: LayoutGrid },
            { id: 'table', label: 'Schedule Table', icon: List },
            { id: 'timeline', label: 'Timeline', icon: GanttChart },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <Button
                key={tab.id}
                size="sm"
                variant={view === tab.id ? 'default' : 'outline'}
                onClick={() => setView(tab.id as PlannerView)}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </Button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Badge variant="secondary">Minggu Efektif: {totalEffectiveWeeks} pekan</Badge>
          <Badge variant="default">Total Alokasi: {totalJP} JP</Badge>
        </div>
      </div>

      {/* 1. Calendar View */}
      {view === 'calendar' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>
                {activeMonthDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
              </CardTitle>
              <CardDescription>Kalender pendidikan, jadwal mengajar, asesmen, dan hari libur.</CardDescription>
            </div>
            <div className="flex gap-1.5">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setActiveMonthDate(new Date(activeMonthDate.getFullYear(), activeMonthDate.getMonth() - 1, 1))
                }
              >
                Sebelumnya
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setActiveMonthDate(new Date(activeMonthDate.getFullYear(), activeMonthDate.getMonth() + 1, 1))
                }
              >
                Berikutnya
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted-foreground mb-2">
              {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d) => (
                <div key={d} className="py-1">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {calendarDays.map((cell, idx) => {
                const dayEvents = cell.dateStr
                  ? schedules.filter((s) => s.date === cell.dateStr)
                  : [];
                return (
                  <div
                    key={idx}
                    className={`min-h-[84px] rounded-lg border border-border p-1.5 text-left ${
                      cell.dayNum ? 'bg-card' : 'bg-muted/20'
                    }`}
                  >
                    {cell.dayNum && (
                      <>
                        <p className="text-xs font-semibold text-foreground">{cell.dayNum}</p>
                        <div className="mt-1 space-y-1">
                          {dayEvents.map((ev) => (
                            <div
                              key={ev.id}
                              className={`rounded px-1.5 py-0.5 text-[10px] font-medium truncate ${EVENT_COLORS[ev.eventType]}`}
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
          </CardContent>
        </Card>
      )}

      {/* 2. Monthly View (Editable Effective Weeks & JP Calculator) */}
      {view === 'monthly' && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle>Perhitungan Minggu Efektif & Alokasi Jam Pelajaran</CardTitle>
              <CardDescription>
                Edit langsung jumlah pekan dan pekan tidak efektif, lalu tandai verifikasi guru.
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
              <thead className="bg-muted/50 border-y border-border">
                <tr>
                  <th className="p-3 text-left">Bulan</th>
                  <th className="p-3 text-left">Semester</th>
                  <th className="p-3 text-left">Jumlah Pekan</th>
                  <th className="p-3 text-left">Tidak Efektif</th>
                  <th className="p-3 text-left">Minggu Efektif</th>
                  <th className="p-3 text-left">Alokasi JP</th>
                  <th className="p-3 text-center">Verifikasi Guru</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {months.map((row, idx) => {
                  const eff = Math.max(0, row.totalWeeks - row.nonEffectiveWeeks);
                  return (
                    <tr key={row.month}>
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
                      <td className="p-3 font-semibold text-primary">{eff} pekan</td>
                      <td className="p-3 font-semibold">{eff * hoursPerWeek} JP</td>
                      <td className="p-3 text-center">
                        <Button
                          size="sm"
                          variant={row.verified ? 'secondary' : 'ghost'}
                          onClick={() =>
                            setMonths((prev) =>
                              prev.map((m, i) => (i === idx ? { ...m, verified: !m.verified } : m)),
                            )
                          }
                        >
                          <CheckCircle2
                            className={`h-4 w-4 ${row.verified ? 'text-emerald-600' : 'text-muted-foreground'}`}
                          />
                        </Button>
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
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {DAYS.map((day) => {
            const dayItems = schedules.filter((s) => s.dayOfWeek === day);
            return (
              <Card key={day}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">{day}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {dayItems.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Belum ada jadwal di hari {day}.</p>
                  ) : (
                    dayItems.map((item) => (
                      <div key={item.id} className="rounded-lg border border-border p-2.5 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground">{item.title}</span>
                          <Badge variant="outline">{item.jpAllocation} JP</Badge>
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
          <Skeleton className="h-44 w-full" />
        ) : schedules.length === 0 ? (
          <EmptyState
            icon={<CalendarIcon className="h-6 w-6" />}
            title="Belum ada agenda tersimpan"
            description="Tambahkan jadwal pembelajaran, tanggal asesmen, proyek P5, atau hari libur ke Firestore."
            action={<Button onClick={() => setCreateOpen(true)}>Tambah Agenda Pertama</Button>}
          />
        ) : (
          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 border-b border-border text-xs text-muted-foreground">
                  <tr>
                    <th className="p-3 text-left">Tanggal & Hari</th>
                    <th className="p-3 text-left">Agenda / Materi</th>
                    <th className="p-3 text-left">Mapel & Kelas</th>
                    <th className="p-3 text-left">Jenis</th>
                    <th className="p-3 text-left">JP</th>
                    <th className="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {schedules.map((s) => (
                    <tr key={s.id}>
                      <td className="p-3 text-xs">
                        <p className="font-medium">{s.date}</p>
                        <p className="text-muted-foreground">{s.dayOfWeek}, {s.startTime}–{s.endTime}</p>
                      </td>
                      <td className="p-3">
                        <p className="font-medium">{s.title}</p>
                        {s.notes && <p className="text-xs text-muted-foreground">{s.notes}</p>}
                      </td>
                      <td className="p-3 text-xs">{s.subject} • {s.gradeLevel}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${EVENT_COLORS[s.eventType]}`}>
                          {s.eventType}
                        </span>
                      </td>
                      <td className="p-3 text-xs font-semibold">{s.jpAllocation} JP</td>
                      <td className="p-3 text-right">
                        <Button size="icon" variant="ghost" className="text-destructive" onClick={() => setDeleteTarget(s)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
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
            <CardDescription>Urutan kronologis agenda pembelajaran sepanjang semester.</CardDescription>
          </CardHeader>
          <CardContent>
            {schedules.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada agenda untuk ditampilkan pada timeline.</p>
            ) : (
              <div className="relative border-l-2 border-primary/30 ml-3 pl-6 space-y-5">
                {schedules.map((s) => (
                  <div key={s.id} className="relative">
                    <span className="absolute -left-[31px] top-1 h-3 w-3 rounded-full bg-primary ring-4 ring-background" />
                    <p className="text-xs font-semibold text-primary">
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
            <div className="space-y-1 sm:col-span-2">
              <Label>Judul Agenda / Materi *</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Contoh: Pertemuan 3 — Aplikasi SPLTV / PTS Ganjil" />
            </div>
            <div className="space-y-1">
              <Label>Jenis Agenda</Label>
              <Select value={form.eventType} onChange={(e) => setForm({ ...form, eventType: e.target.value as AcademicScheduleItem['eventType'] })}>
                <option value="pembelajaran">Pembelajaran</option>
                <option value="asesmen">Asesmen / Ujian</option>
                <option value="proyek_p5">Proyek P5</option>
                <option value="jurnal">Jurnal Mengajar</option>
                <option value="libur">Hari Libur</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Tanggal</Label>
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Hari</Label>
              <Select value={form.dayOfWeek} onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })}>
                {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Alokasi JP</Label>
              <Input type="number" min={0} max={12} value={form.jpAllocation} onChange={(e) => setForm({ ...form, jpAllocation: Number(e.target.value) })} />
            </div>
            <div className="space-y-1">
              <Label>Mata Pelajaran</Label>
              <Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Matematika" />
            </div>
            <div className="space-y-1">
              <Label>Kelas</Label>
              <Input value={form.gradeLevel} onChange={(e) => setForm({ ...form, gradeLevel: e.target.value })} placeholder="Kelas 10" />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Catatan (Opsional)</Label>
              <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Batal</Button>
            <Button disabled={!form.title.trim() || createMutation.isPending} onClick={() => createMutation.mutate()}>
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
    </div>
  );
}
