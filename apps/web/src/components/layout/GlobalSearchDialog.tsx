import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, FileText, Sparkles } from 'lucide-react';
import { MODULE_REGISTRY } from '@edudoc/shared';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ModuleIcon } from '@/components/common/ModuleIcon';
import { useUIStore } from '@/stores/uiStore';
import { useAuthStore } from '@/stores/authStore';
import { documentService } from '@/services/documentService';

export function GlobalSearchDialog() {
  const { commandOpen, setCommandOpen } = useUIStore();
  const uid = useAuthStore((s) => s.firebaseUser?.uid);
  const navigate = useNavigate();
  const [queryText, setQueryText] = useState('');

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
    queryFn: () => documentService.listDocuments({ ownerId: uid!, pageSize: 25 }),
    enabled: Boolean(uid) && commandOpen,
    staleTime: 60_000,
  });

  const q = queryText.trim().toLowerCase();

  const matchedModules = useMemo(() => {
    if (!q) return MODULE_REGISTRY.slice(0, 8);
    return MODULE_REGISTRY.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.shortName.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q),
    );
  }, [q]);

  const matchedDocs = useMemo(() => {
    const items = recentDocs?.items ?? [];
    if (!q) return items.slice(0, 5);
    return items.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.subject.toLowerCase().includes(q) ||
        d.topic.toLowerCase().includes(q),
    );
  }, [q, recentDocs]);

  const go = (path: string) => {
    setCommandOpen(false);
    setQueryText('');
    navigate(path);
  };

  return (
    <Dialog open={commandOpen} onOpenChange={setCommandOpen}>
      <DialogContent className="max-w-xl p-0 overflow-hidden">
        <DialogTitle className="sr-only">Pencarian Global EduDoc AI</DialogTitle>
        <div className="flex items-center border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground mr-3 shrink-0" />
          <Input
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Cari 20 modul AI, dokumen pembelajaran, atau mata pelajaran..."
            className="border-0 focus-visible:ring-0 h-8 px-0 bg-transparent"
            autoFocus
          />
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          <div>
            <p className="px-2 pb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Modul & Generator AI
            </p>
            {matchedModules.length === 0 ? (
              <p className="px-2 py-2 text-sm text-muted-foreground">Tidak ada modul yang cocok.</p>
            ) : (
              <div className="space-y-1">
                {matchedModules.map((mod) => (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => go(mod.route)}
                    className="w-full flex items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-accent transition-colors cursor-pointer"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-secondary text-primary shrink-0">
                      <ModuleIcon name={mod.icon} className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">{mod.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{mod.description}</p>
                    </div>
                    <Sparkles className="h-3.5 w-3.5 text-primary/60 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {matchedDocs.length > 0 && (
            <div>
              <p className="px-2 pb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Dokumen Saya
              </p>
              <div className="space-y-1">
                {matchedDocs.map((docItem) => (
                  <button
                    key={docItem.id}
                    type="button"
                    onClick={() => go(`/documents/${docItem.id}`)}
                    className="w-full flex items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-accent transition-colors cursor-pointer"
                  >
                    <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">{docItem.title}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {docItem.subject} • {docItem.gradeLevel}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
