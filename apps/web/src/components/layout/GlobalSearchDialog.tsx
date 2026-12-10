import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Command } from 'cmdk';
import {
  Bot,
  CalendarRange,
  Database,
  FileSearch,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LayoutTemplate,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { MODULE_REGISTRY } from '@edudoc/shared';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { ModuleIcon } from '@/components/common/ModuleIcon';
import { useUIStore } from '@/stores/uiStore';
import { useAuthStore } from '@/stores/authStore';
import { documentService } from '@/services/documentService';

export function GlobalSearchDialog() {
  const { commandOpen, setCommandOpen, theme, setTheme } = useUIStore();
  const { firebaseUser, userRecord } = useAuthStore();
  const uid = firebaseUser?.uid;
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(!commandOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandOpen, setCommandOpen]);

  const { data: recentDocs } = useQuery({
    queryKey: ['documents', 'search-cache', uid],
    queryFn: () => documentService.listDocuments({ ownerId: uid!, pageSize: 20 }),
    enabled: Boolean(uid) && commandOpen,
    staleTime: 60_000,
  });

  const go = (path: string) => {
    setCommandOpen(false);
    navigate(path);
  };

  return (
    <Dialog open={commandOpen} onOpenChange={setCommandOpen}>
      <DialogContent className="max-w-xl p-0 overflow-hidden gap-0">
        <DialogTitle className="sr-only">Command Palette EduDoc AI</DialogTitle>
        <Command label="Command Palette EduDoc AI" className="flex flex-col bg-card">
          <div className="flex items-center border-b border-border px-4 py-3">
            <Search className="h-4 w-4 text-muted-foreground mr-3 shrink-0" />
            <Command.Input
              placeholder="Ketik perintah, cari 20 modul AI, atau buka dokumen..."
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
              autoFocus
            />
            <kbd className="hidden sm:inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-[62vh] overflow-y-auto p-2.5 space-y-2">
            <Command.Empty className="py-10 text-center text-sm text-muted-foreground">
              Tidak ditemukan hasil yang cocok.
            </Command.Empty>

            <Command.Group heading="Navigasi Cepat">
              {[
                { label: 'Dashboard Overview', to: '/dashboard', icon: LayoutDashboard },
                { label: 'Asisten AI Mengajar', to: '/assistant', icon: Bot },
                { label: 'Dokumen Saya', to: '/documents', icon: FolderKanban },
                { label: 'Perpustakaan Template', to: '/templates', icon: LayoutTemplate },
                { label: 'Bank Soal Interaktif', to: '/question-bank', icon: Database },
                { label: 'Academic Planner & Kalender', to: '/academic-planner', icon: CalendarRange },
                { label: 'Pembaca Referensi AI', to: '/references', icon: FileSearch },
                { label: 'Profil & Pengaturan Akun', to: '/settings', icon: Settings },
              ].map((nav) => {
                const Icon = nav.icon;
                return (
                  <Command.Item
                    key={nav.to}
                    value={nav.label}
                    onSelect={() => go(nav.to)}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium cursor-pointer transition-colors"
                  >
                    <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="flex-1 truncate">{nav.label}</span>
                  </Command.Item>
                );
              })}

              {userRecord?.role === 'admin' && (
                <Command.Item
                  value="Admin Control Panel RBAC"
                  onSelect={() => go('/admin')}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium cursor-pointer transition-colors"
                >
                  <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                  <span className="flex-1 truncate">Admin Control Panel</span>
                </Command.Item>
              )}

              <Command.Item
                value="Ganti Tema Dark Mode Light Mode"
                onSelect={() => {
                  setTheme(theme === 'dark' ? 'light' : 'dark');
                  setCommandOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium cursor-pointer transition-colors"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-500 shrink-0" />
                ) : (
                  <Moon className="h-4 w-4 text-indigo-500 shrink-0" />
                )}
                <span className="flex-1 truncate">
                  Beralih ke {theme === 'dark' ? 'Mode Terang (Light)' : 'Mode Gelap (Dark)'}
                </span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Generator Dokumen AI">
              {MODULE_REGISTRY.filter((m) => m.isGenerator).map((mod) => (
                <Command.Item
                  key={mod.id}
                  value={`${mod.name} ${mod.shortName} ${mod.description}`}
                  onSelect={() => go(mod.route)}
                  className="flex items-center gap-3 rounded-lg px-2.5 py-2 cursor-pointer transition-colors"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-secondary text-primary shrink-0">
                    <ModuleIcon name={mod.icon} className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-foreground truncate">{mod.name}</p>
                    <p className="text-[11px] text-muted-foreground truncate">{mod.description}</p>
                  </div>
                  <Sparkles className="h-3.5 w-3.5 text-primary/60 shrink-0" />
                </Command.Item>
              ))}
            </Command.Group>

            {(recentDocs?.items?.length ?? 0) > 0 && (
              <Command.Group heading="Dokumen Saya">
                {(recentDocs?.items ?? []).map((docItem) => (
                  <Command.Item
                    key={docItem.id}
                    value={`${docItem.title} ${docItem.subject} ${docItem.topic}`}
                    onSelect={() => go(`/documents/${docItem.id}`)}
                    className="flex items-center gap-3 rounded-lg px-2.5 py-2 cursor-pointer transition-colors"
                  >
                    <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-foreground truncate">{docItem.title}</p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {docItem.subject} • {docItem.gradeLevel}
                      </p>
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>

          <div className="flex items-center justify-between border-t border-border bg-muted/40 px-4 py-2 text-[11px] text-muted-foreground">
            <span>Gunakan panah ↑↓ & Enter untuk memilih</span>
            <span className="font-mono">EduDoc AI Command</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
