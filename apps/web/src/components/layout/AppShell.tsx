import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  Bell,
  BookOpenCheck,
  Bot,
  CalendarRange,
  CheckCheck,
  Database,
  FileSearch,
  FolderKanban,
  History,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import { authService } from '@/services/authService';
import { catalogService } from '@/services/catalogService';
import { Button } from '@/components/ui/button';
import { GlobalSearchDialog } from './GlobalSearchDialog';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/generators', label: 'Generator Dokumen (15)', icon: Sparkles },
  { to: '/documents', label: 'Dokumen Saya', icon: FolderKanban },
  { to: '/question-bank', label: 'Bank Soal Interaktif', icon: Database },
  { to: '/academic-planner', label: 'Academic Planner', icon: CalendarRange },
  { to: '/student-reports', label: 'Laporan Siswa (Batch)', icon: Award },
  { to: '/templates', label: 'Perpustakaan Template', icon: LayoutTemplate },
  { to: '/references', label: 'Pembaca Referensi AI', icon: FileSearch },
  { to: '/assistant', label: 'Asisten AI Mengajar', icon: Bot },
  { to: '/history', label: 'Riwayat Generasi', icon: History },
];

export function AppShell() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { firebaseUser, userRecord, clearSession } = useAuthStore();
  const { theme, setTheme, mobileMenuOpen, setMobileMenuOpen, setCommandOpen } = useUIStore();
  const [notifOpen, setNotifOpen] = useState(false);

  const uid = firebaseUser?.uid;

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', uid],
    queryFn: () => catalogService.listNotifications(uid!),
    enabled: Boolean(uid),
    staleTime: 30_000,
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markAllRead = useMutation({
    mutationFn: () => catalogService.markAllNotificationsRead(notifications),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', uid] });
    },
  });

  const handleLogout = async () => {
    await authService.logout();
    clearSession();
    toast.success('Anda telah keluar dari EduDoc AI.');
    navigate('/login', { replace: true });
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const SidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5 border-b border-border">
        <Link to="/dashboard" className="flex items-center gap-2.5" onClick={() => setMobileMenuOpen(false)}>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <BookOpenCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold leading-none text-foreground">EduDoc AI</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">Teaching Assistant</p>
          </div>
        </Link>
        <button
          type="button"
          className="lg:hidden p-1.5 rounded-lg hover:bg-muted"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Tutup menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-border p-3 space-y-1">
        {userRecord?.role === 'admin' && (
          <NavLink
            to="/admin"
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-primary hover:bg-accent',
              )
            }
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Admin Panel</span>
          </NavLink>
        )}
        <NavLink
          to="/settings"
          onClick={() => setMobileMenuOpen(false)}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-secondary text-secondary-foreground'
                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
            )
          }
        >
          <Settings className="h-4 w-4" />
          <span>Profil & Pengaturan</span>
        </NavLink>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background text-foreground overflow-x-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        Lewati ke konten utama
      </a>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-border bg-card z-30 no-print">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-card border-r border-border z-10 h-full">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-border bg-card/90 backdrop-blur-md px-4 sm:px-6 no-print">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex items-center gap-2.5 w-full max-w-md rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="truncate flex-1 text-left">Cari modul, dokumen, atau template...</span>
              <kbd className="hidden sm:inline-flex items-center rounded border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium">
                Ctrl+K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Ganti tema">
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            {/* Notification Center */}
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifikasi"
                className="relative"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary" />
                )}
              </Button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-border bg-card shadow-lg z-40 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                    <span className="text-sm font-semibold">Notifikasi ({unreadCount})</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllRead.mutate()}
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline cursor-pointer"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Tandai semua dibaca
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-border">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-center text-xs text-muted-foreground">Belum ada notifikasi.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={async () => {
                            if (!n.isRead) {
                              await catalogService.markNotificationRead(n.id);
                              queryClient.invalidateQueries({ queryKey: ['notifications', uid] });
                            }
                            setNotifOpen(false);
                            if (n.actionUrl) navigate(n.actionUrl);
                          }}
                          className={cn(
                            'w-full text-left px-4 py-3 hover:bg-muted/60 transition-colors cursor-pointer',
                            !n.isRead && 'bg-secondary/40',
                          )}
                        >
                          <p className="text-xs font-semibold text-foreground">{n.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/settings"
              className="flex items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5 hover:bg-muted transition-colors"
            >
              {userRecord?.photoURL || firebaseUser?.photoURL ? (
                <img
                  src={userRecord?.photoURL || firebaseUser?.photoURL || ''}
                  alt="Avatar"
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/15 text-primary text-xs font-semibold">
                  <User className="h-3.5 w-3.5" />
                </div>
              )}
              <div className="hidden md:block text-left">
                <p className="text-xs font-semibold leading-none max-w-[130px] truncate">
                  {userRecord?.displayName || firebaseUser?.displayName || 'Pendidik'}
                </p>
                <p className="text-[10px] text-muted-foreground mt-0.5 uppercase">
                  {userRecord?.role === 'admin' ? 'Admin' : `Paket ${userRecord?.plan || 'free'}`}
                </p>
              </div>
            </Link>
          </div>
        </header>

        {firebaseUser && !firebaseUser.emailVerified && (
          <div className="bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-900 px-4 sm:px-6 py-2 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2 no-print">
            <span>Email Anda ({firebaseUser.email}) belum terverifikasi. Verifikasi email untuk keamanan akun Anda.</span>
            <Link to="/verify-email" className="font-semibold underline shrink-0">
              Verifikasi Sekarang
            </Link>
          </div>
        )}

        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <GlobalSearchDialog />
    </div>
  );
}
