import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  Bell,
  BookMarked,
  BookOpenCheck,
  Bot,
  CalendarRange,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Database,
  FileEdit,
  FileSearch,
  FileText,
  FolderKanban,
  GanttChart,
  HelpCircle,
  History,
  Keyboard,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Table2,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { MODULE_MAP, type ModuleId } from '@edudoc/shared';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import { authService } from '@/services/authService';
import { catalogService } from '@/services/catalogService';
import { BrandMark } from '@/components/common/BrandMark';
import { Breadcrumbs, type BreadcrumbItem } from '@/components/common/CommonUI';
import { Button, IconButton } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { SimpleTooltip } from '@/components/ui/tooltip';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { GlobalSearchDialog } from './GlobalSearchDialog';

interface SidebarNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  children?: Array<{ to: string; label: string; icon: LucideIcon }>;
}

interface SidebarNavGroup {
  title: string;
  adminOnly?: boolean;
  items: SidebarNavItem[];
}

const NAV_GROUPS: SidebarNavGroup[] = [
  {
    title: 'Overview',
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    title: 'AI Workspace',
    items: [
      { to: '/assistant', label: 'Asisten AI Mengajar', icon: Bot },
      {
        to: '/generators',
        label: 'Generator AI (15)',
        icon: Sparkles,
        end: true,
        children: [
          { to: '/generators/modul-ajar', label: 'Modul Ajar', icon: BookOpenCheck },
          { to: '/generators/rpp', label: 'RPP Generator', icon: FileText },
          { to: '/generators/lkpd', label: 'LKPD Generator', icon: ClipboardList },
          { to: '/generators/teaching-materials', label: 'Bahan Ajar & Handout', icon: BookMarked },
          { to: '/generators/assessment', label: 'Asesmen & Soal', icon: ClipboardCheck },
          { to: '/generators/rubric', label: 'Rubrik Penilaian', icon: Table2 },
          { to: '/generators/prota-promes', label: 'Prota & Promes', icon: GanttChart },
        ],
      },
    ],
  },
  {
    title: 'Document Workspace',
    items: [
      { to: '/documents', label: 'Dokumen Saya', icon: FolderKanban, end: true },
      { to: '/documents?favorites=1', label: 'Favorit', icon: Star },
      { to: '/documents?status=draft', label: 'Draft', icon: FileEdit },
      { to: '/templates', label: 'Perpustakaan Template', icon: LayoutTemplate },
      { to: '/question-bank', label: 'Bank Soal Interaktif', icon: Database },
    ],
  },
  {
    title: 'Resources & Management',
    items: [
      { to: '/references', label: 'Referensi & Reader AI', icon: FileSearch },
      { to: '/academic-planner', label: 'Academic Planner', icon: CalendarRange },
      { to: '/student-reports', label: 'Laporan Siswa (Batch)', icon: Award },
      { to: '/history', label: 'Riwayat Generasi', icon: History },
    ],
  },
  {
    title: 'Administration',
    adminOnly: true,
    items: [{ to: '/admin', label: 'Admin Control Panel', icon: ShieldCheck }],
  },
];

const ROUTE_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  generators: 'Generator AI',
  documents: 'Dokumen Saya',
  'question-bank': 'Bank Soal',
  'academic-planner': 'Academic Planner',
  'student-reports': 'Laporan Siswa',
  templates: 'Perpustakaan Template',
  references: 'Referensi AI',
  assistant: 'Asisten AI',
  history: 'Riwayat Generasi',
  settings: 'Profil & Pengaturan',
  admin: 'Admin Panel',
};

function buildBreadcrumbs(pathname: string): BreadcrumbItem[] {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length === 0 || parts[0] === 'dashboard') {
    return [{ label: 'EduDoc AI', to: '/dashboard' }, { label: 'Dashboard' }];
  }
  const items: BreadcrumbItem[] = [{ label: 'Workspace', to: '/dashboard' }];
  parts.forEach((seg, idx) => {
    const isLast = idx === parts.length - 1;
    const to = '/' + parts.slice(0, idx + 1).join('/');
    let label = ROUTE_LABELS[seg] || seg;
    if (parts[0] === 'generators' && idx === 1) {
      const mod = MODULE_MAP[seg as ModuleId];
      if (mod) label = mod.shortName;
    }
    if (parts[0] === 'documents' && idx === 1) {
      label = 'Smart Editor';
    }
    items.push({ label, to: isLast ? undefined : to });
  });
  return items;
}

export function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { firebaseUser, userRecord, clearSession } = useAuthStore();
  const {
    theme,
    setTheme,
    sidebarOpen,
    toggleSidebar,
    mobileMenuOpen,
    setMobileMenuOpen,
    setCommandOpen,
  } = useUIStore();

  const [notifOpen, setNotifOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [generatorsExpanded, setGeneratorsExpanded] = useState(
    location.pathname.startsWith('/generators'),
  );
  const notifRef = useRef<HTMLDivElement | null>(null);

  const uid = firebaseUser?.uid;
  const isAdmin = userRecord?.role === 'admin';
  const collapsed = !sidebarOpen;

  useEffect(() => {
    if (!notifOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notifOpen]);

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

  const breadcrumbs = useMemo(() => buildBreadcrumbs(location.pathname), [location.pathname]);
  const displayName = userRecord?.displayName || firebaseUser?.displayName || 'Pendidik';
  const photoURL = userRecord?.photoURL || firebaseUser?.photoURL || '';

  const isNavItemActive = (to: string, end?: boolean) => {
    if (to.includes('?')) {
      return `${location.pathname}${location.search}` === to;
    }
    if (end) {
      return location.pathname === to && !location.search;
    }
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  const renderSidebarBody = (isMobileDrawer = false) => {
    const isMini = collapsed && !isMobileDrawer;

    return (
      <div className="flex h-full flex-col bg-card">
        {/* Sidebar Top Brand & Collapse */}
        <div
          className={cn(
            'flex h-14 items-center border-b border-border shrink-0 px-3.5',
            isMini ? 'justify-center' : 'justify-between',
          )}
        >
          <Link
            to="/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className="min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
          >
            <BrandMark size="sm" showText={!isMini} subtitle="Teaching Workspace" />
          </Link>

          {!isMobileDrawer && !isMini && (
            <SimpleTooltip label="Ciutkan sidebar" side="right">
              <IconButton label="Ciutkan sidebar" onClick={toggleSidebar} className="h-8 w-8 text-muted-foreground">
                <PanelLeftClose className="h-4 w-4" />
              </IconButton>
            </SimpleTooltip>
          )}
        </div>

        {isMini && (
          <div className="flex justify-center py-2 border-b border-border">
            <SimpleTooltip label="Perluas sidebar" side="right">
              <IconButton label="Perluas sidebar" onClick={toggleSidebar} className="h-8 w-8 text-muted-foreground">
                <PanelLeftOpen className="h-4 w-4" />
              </IconButton>
            </SimpleTooltip>
          </div>
        )}

        {/* Navigation Groups */}
        <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
          {NAV_GROUPS.filter((g) => !g.adminOnly || isAdmin).map((group) => (
            <div key={group.title} className="space-y-1">
              {!isMini && (
                <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                  {group.title}
                </p>
              )}

              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isNavItemActive(item.to, item.end);
                const hasChildren = Boolean(item.children?.length);

                const linkEl = (
                  <div className="flex items-center gap-0.5">
                    <NavLink
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        'group relative flex flex-1 items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors min-h-[38px]',
                        isMini && 'justify-center px-0',
                        active
                          ? 'bg-secondary text-primary font-semibold'
                          : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                      )}
                    >
                      {active && !isMini && (
                        <span
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-primary"
                          aria-hidden="true"
                        />
                      )}
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0 transition-colors',
                          active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground',
                        )}
                      />
                      {!isMini && <span className="truncate">{item.label}</span>}
                    </NavLink>

                    {hasChildren && !isMini && (
                      <button
                        type="button"
                        onClick={() => setGeneratorsExpanded((v) => !v)}
                        aria-label="Buka atau tutup submenu generator"
                        aria-expanded={generatorsExpanded}
                        className="flex h-8 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                      >
                        {generatorsExpanded ? (
                          <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                );

                return (
                  <div key={item.to}>
                    {isMini ? (
                      <SimpleTooltip label={item.label} side="right">
                        {linkEl}
                      </SimpleTooltip>
                    ) : (
                      linkEl
                    )}

                    {/* Nested Submenu */}
                    {hasChildren && !isMini && generatorsExpanded && (
                      <div className="mt-1 ml-4 pl-2.5 border-l border-border/80 space-y-0.5">
                        {item.children!.map((sub) => {
                          const SubIcon = sub.icon;
                          const subActive = location.pathname === sub.to;
                          return (
                            <NavLink
                              key={sub.to}
                              to={sub.to}
                              onClick={() => setMobileMenuOpen(false)}
                              className={cn(
                                'flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium transition-colors',
                                subActive
                                  ? 'bg-secondary/80 text-primary font-semibold'
                                  : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                              )}
                            >
                              <SubIcon className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{sub.label}</span>
                            </NavLink>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Sidebar Bottom Utilities */}
        <div className="border-t border-border p-2.5 space-y-1 shrink-0">
          {isMini ? (
            <SimpleTooltip label="Pusat Bantuan & Pintasan" side="right">
              <button
                type="button"
                onClick={() => setHelpOpen(true)}
                aria-label="Pusat Bantuan"
                className="w-full flex items-center justify-center rounded-lg py-2 text-muted-foreground hover:bg-muted/70 hover:text-foreground cursor-pointer"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
            </SimpleTooltip>
          ) : (
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-muted-foreground hover:bg-muted/70 hover:text-foreground transition-colors cursor-pointer"
            >
              <HelpCircle className="h-4 w-4 shrink-0" />
              <span className="truncate">Bantuan & Pintasan</span>
            </button>
          )}

          {isMini ? (
            <SimpleTooltip label="Profil & Pengaturan" side="right">
              <NavLink
                to="/settings"
                className={cn(
                  'flex items-center justify-center rounded-lg py-2 transition-colors',
                  location.pathname === '/settings'
                    ? 'bg-secondary text-primary'
                    : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                )}
              >
                <Settings className="h-4 w-4" />
              </NavLink>
            </SimpleTooltip>
          ) : (
            <NavLink
              to="/settings"
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
                location.pathname === '/settings'
                  ? 'bg-secondary text-primary font-semibold'
                  : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
              )}
            >
              <Settings className="h-4 w-4 shrink-0" />
              <span className="truncate">Profil & Pengaturan</span>
            </NavLink>
          )}

          {!isMini && (
            <div className="pt-2 mt-1 border-t border-border/70">
              <Link
                to="/settings"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-xl p-2 hover:bg-muted/60 transition-colors"
              >
                <Avatar src={photoURL} name={displayName} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-foreground truncate">{displayName}</p>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {isAdmin ? 'Administrator' : `Paket ${userRecord?.plan || 'free'}`}
                  </p>
                </div>
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-background text-foreground overflow-x-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground shadow-md"
      >
        Lewati ke konten utama
      </a>

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 border-r border-border bg-card z-30 transition-[width] duration-200 ease-out no-print',
          collapsed ? 'lg:w-[68px]' : 'lg:w-[260px]',
        )}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Navigation Drawer (Radix Sheet) */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="p-0 w-72 lg:hidden">
          <SheetTitle className="sr-only">Menu Navigasi EduDoc AI</SheetTitle>
          {renderSidebarBody(true)}
        </SheetContent>
      </Sheet>

      {/* Main Content Wrapper */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-[padding] duration-200 ease-out',
          collapsed ? 'lg:pl-[68px]' : 'lg:pl-[260px]',
        )}
      >
        {/* Top Application Header */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-border bg-card/85 backdrop-blur-md px-4 sm:px-6 no-print">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <IconButton
              label="Buka menu navigasi"
              className="lg:hidden h-9 w-9"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </IconButton>

            <div className="hidden md:block min-w-0">
              <Breadcrumbs items={breadcrumbs} />
            </div>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex items-center gap-2 w-full max-w-xs sm:max-w-sm md:ml-auto lg:ml-4 rounded-lg border border-border bg-surface/80 px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate flex-1 text-left">Cari modul, dokumen, perintah...</span>
              <kbd className="hidden sm:inline-flex items-center rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                Ctrl+K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <SimpleTooltip label={theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}>
              <IconButton label="Ganti tema" onClick={toggleTheme} className="h-8.5 w-8.5">
                {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
              </IconButton>
            </SimpleTooltip>

            {/* Notification Popover */}
            <div className="relative" ref={notifRef}>
              <SimpleTooltip label="Notifikasi">
                <IconButton
                  label="Notifikasi"
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative h-8.5 w-8.5"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
                    </span>
                  )}
                </IconButton>
              </SimpleTooltip>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-popover shadow-lg z-40 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-foreground">Notifikasi</span>
                      {unreadCount > 0 && <Badge variant="default">{unreadCount}</Badge>}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllRead.mutate()}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline cursor-pointer"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Tandai dibaca
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-border">
                    {notifications.length === 0 ? (
                      <p className="p-6 text-center text-xs text-muted-foreground">
                        Belum ada notifikasi baru.
                      </p>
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

            {/* User Profile Dropdown Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Menu profil pengguna"
                  className="flex items-center gap-2 rounded-lg border border-border bg-card px-2 py-1 hover:bg-muted/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Avatar src={photoURL} name={displayName} size="sm" />
                  <div className="hidden sm:block text-left pr-1">
                    <p className="text-xs font-semibold leading-none max-w-[120px] truncate text-foreground">
                      {displayName}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wide">
                      {isAdmin ? 'Admin' : userRecord?.plan || 'free'}
                    </p>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground hidden sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <p className="text-xs font-semibold text-foreground truncate">{displayName}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{firebaseUser?.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate('/settings')}>
                  <Settings className="h-3.5 w-3.5" />
                  Profil & Pengaturan
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setHelpOpen(true)}>
                  <HelpCircle className="h-3.5 w-3.5" />
                  Bantuan & Pintasan Keyboard
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem onSelect={() => navigate('/admin')}>
                    <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                    Admin Control Panel
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem destructive onSelect={handleLogout}>
                  <LogOut className="h-3.5 w-3.5" />
                  Keluar dari Akun
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Unverified Email Notice */}
        {firebaseUser && !firebaseUser.emailVerified && (
          <div className="bg-amber-500/10 border-b border-amber-500/25 px-4 sm:px-6 py-2 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2 no-print">
            <span className="truncate">
              Email Anda (<strong>{firebaseUser.email}</strong>) belum terverifikasi.
            </span>
            <Link to="/verify-email" className="font-semibold underline shrink-0 hover:opacity-80">
              Verifikasi Sekarang
            </Link>
          </div>
        )}

        {/* Main Workspace Canvas */}
        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Command Palette (Ctrl+K) */}
      <GlobalSearchDialog />

      {/* Help & Keyboard Shortcuts Dialog */}
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Keyboard className="h-4 w-4 text-primary" />
              Panduan & Pintasan EduDoc AI
            </DialogTitle>
            <DialogDescription>
              Akses cepat untuk mempercepat penyusunan dokumen pembelajaran Anda.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-border bg-surface/60 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Buka Command Palette</span>
                <kbd className="rounded border border-border bg-card px-2 py-0.5 font-mono text-[11px]">Ctrl + K</kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Kirim pesan di Asisten AI</span>
                <kbd className="rounded border border-border bg-card px-2 py-0.5 font-mono text-[11px]">Enter</kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Baris baru di Asisten AI</span>
                <kbd className="rounded border border-border bg-card px-2 py-0.5 font-mono text-[11px]">Shift + Enter</kbd>
              </div>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              Seluruh draft hasil AI disarankan untuk ditinjau terlebih dahulu di <strong>Smart Document Editor</strong> sebelum diekspor ke DOCX, PDF, XLSX, atau PPTX.
            </p>
            <div className="flex justify-end pt-1">
              <Button size="sm" onClick={() => setHelpOpen(false)}>Mengerti</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
