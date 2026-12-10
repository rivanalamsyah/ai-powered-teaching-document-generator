import type React from 'react';
import { motion } from 'motion/react';
import { Check, FileText, Moon, ShieldCheck, Sparkles, Sun } from 'lucide-react';
import { BrandMark } from '@/components/common/BrandMark';
import { IconButton } from '@/components/ui/button';
import { useUIStore } from '@/stores/uiStore';

interface AuthLayoutProps {
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthLayout({ title, description, children, footer }: AuthLayoutProps) {
  const { theme, setTheme } = useUIStore();

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-background text-foreground">
      {/* Left Brand & Editorial Preview Panel (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-5 relative flex-col justify-between overflow-hidden bg-slate-950 p-10 xl:p-12 text-slate-100 border-r border-slate-800/80">
        {/* Subtle Architectural Grid & Restrained Accent Glow */}
        <div className="pointer-events-none absolute inset-0 bg-saas-grid opacity-70" />
        <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />

        <div className="relative z-10">
          <BrandMark size="md" inverted subtitle="AI Education SaaS Workspace" />
        </div>

        <div className="relative z-10 space-y-7 my-auto py-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/25 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-300">
              <Sparkles className="h-3.5 w-3.5" />
              Google Gemini AI Structured Engine
            </div>
            <h1 className="font-display text-3xl xl:text-[2.15rem] font-bold leading-[1.18] tracking-tight text-white">
              Workspace Cerdas untuk Perangkat Ajar Profesional.
            </h1>
            <p className="text-sm text-slate-300/90 leading-relaxed max-w-md">
              Rancang Modul Ajar, RPP, LKPD, Asesmen HOTS, Rubrik, hingga Laporan Siswa yang terstruktur, dapat disunting di editor modern, dan siap ekspor.
            </p>
          </div>

          {/* Minimal Abstract Document Preview Card */}
          <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-5 shadow-lg space-y-3.5 max-w-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/20 text-blue-300">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">Modul Ajar — Fase E</p>
                  <p className="text-[11px] text-slate-400">Kurikulum Merdeka • Terstruktur</p>
                </div>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                Siap Ekspor
              </span>
            </div>

            <div className="space-y-2 pt-1 border-t border-white/10">
              {[
                '15 Generator Spesifik & Validasi Schema Zod',
                'Smart Tiptap Editor + AI Quality Reviewer',
                'Ekspor Nyata DOCX, PDF A4, XLSX & PPTX',
              ].map((item) => (
                <div key={item} className="flex items-center gap-2 text-xs text-slate-300">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-blue-500/20 text-blue-300 shrink-0">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-1.5 pt-1">
              {['DOCX', 'PDF', 'XLSX', 'PPTX'].map((fmt) => (
                <span
                  key={fmt}
                  className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-300"
                >
                  {fmt}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400">
          <span>© {new Date().getFullYear()} EduDoc AI</span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Privasi & Isolasi Data Guru
          </span>
        </div>
      </aside>

      {/* Right Form Panel */}
      <div className="lg:col-span-7 xl:col-span-7 flex flex-col min-h-screen">
        <header className="flex items-center justify-between px-5 sm:px-8 h-16 shrink-0">
          <div className="lg:hidden">
            <BrandMark size="sm" subtitle="" />
          </div>
          <div className="hidden lg:block" />
          <IconButton
            label="Ganti tema terang atau gelap"
            variant="outline"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </IconButton>
        </header>

        <main className="flex-1 flex items-center justify-center px-5 sm:px-8 pb-10 pt-2">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="w-full max-w-[430px] space-y-6"
          >
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">{title}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 sm:p-7 shadow-sm">
              {children}
            </div>

            {footer && <div className="text-center text-sm text-muted-foreground">{footer}</div>}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
