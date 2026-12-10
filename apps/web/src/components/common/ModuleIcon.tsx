import {
  Award,
  BookMarked,
  BookOpenCheck,
  Bot,
  Brain,
  CalendarCheck,
  CalendarRange,
  ClipboardCheck,
  ClipboardList,
  Database,
  FileSearch,
  FileText,
  FolderKanban,
  GanttChart,
  HelpCircle,
  LayoutTemplate,
  NotebookPen,
  PenTool,
  Table2,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  CalendarCheck,
  BookOpenCheck,
  FileText,
  ClipboardList,
  BookMarked,
  ClipboardCheck,
  Database,
  HelpCircle,
  Brain,
  Table2,
  CalendarRange,
  GanttChart,
  NotebookPen,
  Award,
  TrendingUp,
  Bot,
  PenTool,
  LayoutTemplate,
  FolderKanban,
  FileSearch,
};

export function ModuleIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICON_MAP[name] ?? FileText;
  return <Icon className={className ?? 'h-5 w-5'} />;
}
