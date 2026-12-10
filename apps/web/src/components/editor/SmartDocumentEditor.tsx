import { useEffect, useState } from 'react';
import { Node, mergeAttributes } from '@tiptap/core';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import Placeholder from '@tiptap/extension-placeholder';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import LinkExtension from '@tiptap/extension-link';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTodo,
  Quote,
  Redo,
  Replace,
  Scissors,
  Sparkles,
  Strikethrough,
  Table as TableIcon,
  Underline as UnderlineIcon,
  Undo,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const CustomImage = Node.create({
  name: 'image',
  group: 'block',
  atom: true,
  addAttributes() {
    return {
      src: { default: null },
      alt: { default: '' },
    };
  },
  parseHTML() {
    return [{ tag: 'img[src]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'img',
      mergeAttributes(HTMLAttributes, {
        class: 'max-w-full rounded-xl border border-border my-4 mx-auto block',
      }),
    ];
  },
});

const PageBreak = Node.create({
  name: 'pageBreak',
  group: 'block',
  atom: true,
  parseHTML() {
    return [{ tag: 'div[data-page-break="true"]' }];
  },
  renderHTML() {
    return [
      'div',
      {
        'data-page-break': 'true',
        style: 'page-break-after: always; break-after: page;',
        class:
          'my-6 border-t-2 border-dashed border-primary/35 text-center text-[11px] font-mono text-muted-foreground pt-1.5 select-none',
      },
      '— Pemisah Halaman (Page Break) —',
    ];
  },
});

interface SmartDocumentEditorProps {
  content: string;
  headerText?: string;
  footerText?: string;
  onChange: (html: string) => void;
  onRequestAIRefine?: (selectedText: string) => void;
}

export function SmartDocumentEditor({
  content,
  headerText,
  footerText,
  onChange,
  onRequestAIRefine,
}: SmartDocumentEditorProps) {
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Highlight,
      LinkExtension.configure({ openOnClick: false }),
      CustomImage,
      PageBreak,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({ placeholder: 'Mulai menyunting dokumen pembelajaran Anda di sini...' }),
    ],
    content,
    onUpdate: ({ editor: instance }) => {
      onChange(instance.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'edudoc-prose min-h-[600px] p-6 sm:p-10 focus:outline-none',
      },
    },
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content, false);
    }
  }, [content, editor]);

  if (!editor) return null;

  const handleAiSelection = () => {
    const { from, to } = editor.state.selection;
    const selectedText = editor.state.doc.textBetween(from, to, ' ').trim();
    onRequestAIRefine?.(selectedText);
  };

  const handleInsertImage = () => {
    const url = window.prompt('Masukkan URL gambar (https://...):');
    if (!url || !url.trim()) return;
    editor
      .chain()
      .focus()
      .insertContent({ type: 'image', attrs: { src: url.trim(), alt: 'Ilustrasi Pembelajaran' } })
      .run();
  };

  const handleSetLink = () => {
    const prevUrl = editor.getAttributes('link').href || '';
    const url = window.prompt('Masukkan tautan URL (https://...):', prevUrl);
    if (url === null) return;
    if (url.trim() === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
  };

  const handleInsertPageBreak = () => {
    editor.chain().focus().insertContent({ type: 'pageBreak' }).run();
  };

  const handleReplaceAll = () => {
    const q = findQuery.trim();
    if (!q) return;
    const currentHtml = editor.getHTML();
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'gi');
    const matches = currentHtml.match(regex);
    if (!matches || matches.length === 0) {
      toast.info(`Teks "${q}" tidak ditemukan.`);
      return;
    }
    const nextHtml = currentHtml.replace(regex, replaceQuery);
    editor.commands.setContent(nextHtml, true);
    toast.success(`${matches.length} kemunculan "${q}" berhasil diganti.`);
  };

  const tb = (active: boolean) => (active ? 'secondary' : 'ghost') as 'secondary' | 'ghost';

  return (
    <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
      {/* Sticky Formatting Toolbar */}
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-border bg-surface/95 backdrop-blur-sm px-2.5 py-2 no-print">
        <Button type="button" size="icon" className="h-8 w-8" variant={tb(editor.isActive('bold'))} onClick={() => editor.chain().focus().toggleBold().run()} title="Tebal (Ctrl+B)" aria-label="Tebal">
          <Bold className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" size="icon" className="h-8 w-8" variant={tb(editor.isActive('italic'))} onClick={() => editor.chain().focus().toggleItalic().run()} title="Miring (Ctrl+I)" aria-label="Miring">
          <Italic className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" size="icon" className="h-8 w-8" variant={tb(editor.isActive('underline'))} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Garis Bawah" aria-label="Garis Bawah">
          <UnderlineIcon className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" size="icon" className="h-8 w-8" variant={tb(editor.isActive('strike'))} onClick={() => editor.chain().focus().toggleStrike().run()} title="Coret" aria-label="Coret">
          <Strikethrough className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" size="icon" className="h-8 w-8" variant={tb(editor.isActive('highlight'))} onClick={() => editor.chain().focus().toggleHighlight().run()} title="Sorot" aria-label="Sorot">
          <Highlighter className="h-3.5 w-3.5" />
        </Button>

        <span className="h-5 w-px bg-border mx-1" />

        <Button type="button" size="icon" className="h-8 w-8" variant={tb(editor.isActive('heading', { level: 1 }))} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="Heading 1" aria-label="Heading 1">
          <Heading1 className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" size="icon" className="h-8 w-8" variant={tb(editor.isActive('heading', { level: 2 }))} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="Heading 2" aria-label="Heading 2">
          <Heading2 className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" size="icon" className="h-8 w-8" variant={tb(editor.isActive('heading', { level: 3 }))} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} title="Heading 3" aria-label="Heading 3">
          <Heading3 className="h-3.5 w-3.5" />
        </Button>

        <span className="h-5 w-px bg-border mx-1" />

        <Button type="button" size="icon" className="h-8 w-8" variant={tb(editor.isActive('bulletList'))} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Daftar Poin" aria-label="Daftar Poin">
          <List className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" size="icon" className="h-8 w-8" variant={tb(editor.isActive('orderedList'))} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Daftar Bernomor" aria-label="Daftar Bernomor">
          <ListOrdered className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" size="icon" className="h-8 w-8" variant={tb(editor.isActive('taskList'))} onClick={() => editor.chain().focus().toggleTaskList().run()} title="Checklist" aria-label="Checklist">
          <ListTodo className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" size="icon" className="h-8 w-8" variant={tb(editor.isActive('blockquote'))} onClick={() => editor.chain().focus().toggleBlockquote().run()} title="Kutipan" aria-label="Kutipan">
          <Quote className="h-3.5 w-3.5" />
        </Button>

        <span className="h-5 w-px bg-border mx-1" />

        <Button type="button" size="icon" className="h-8 w-8" variant="ghost" onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} title="Sisipkan Tabel 3x3" aria-label="Sisipkan Tabel">
          <TableIcon className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" size="icon" className="h-8 w-8" variant={tb(editor.isActive('link'))} onClick={handleSetLink} title="Sisipkan Tautan" aria-label="Sisipkan Tautan">
          <Link2 className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" size="icon" className="h-8 w-8" variant="ghost" onClick={handleInsertImage} title="Sisipkan Gambar" aria-label="Sisipkan Gambar">
          <ImagePlus className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" size="icon" className="h-8 w-8" variant="ghost" onClick={handleInsertPageBreak} title="Pemisah Halaman" aria-label="Pemisah Halaman">
          <Scissors className="h-3.5 w-3.5" />
        </Button>

        <span className="h-5 w-px bg-border mx-1" />

        <Button type="button" size="icon" className="h-8 w-8" variant="ghost" onClick={() => editor.chain().focus().setTextAlign('left').run()} title="Rata Kiri" aria-label="Rata Kiri">
          <AlignLeft className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" size="icon" className="h-8 w-8" variant="ghost" onClick={() => editor.chain().focus().setTextAlign('center').run()} title="Rata Tengah" aria-label="Rata Tengah">
          <AlignCenter className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" size="icon" className="h-8 w-8" variant="ghost" onClick={() => editor.chain().focus().setTextAlign('right').run()} title="Rata Kanan" aria-label="Rata Kanan">
          <AlignRight className="h-3.5 w-3.5" />
        </Button>

        <span className="h-5 w-px bg-border mx-1" />

        <Button type="button" size="icon" className="h-8 w-8" variant="ghost" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} title="Undo" aria-label="Undo">
          <Undo className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" size="icon" className="h-8 w-8" variant="ghost" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} title="Redo" aria-label="Redo">
          <Redo className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" size="icon" className="h-8 w-8" variant={tb(findOpen)} onClick={() => setFindOpen((o) => !o)} title="Cari & Ganti" aria-label="Cari dan Ganti">
          <Replace className="h-3.5 w-3.5" />
        </Button>

        {onRequestAIRefine && (
          <Button type="button" size="xs" variant="ai" className="ml-auto" onClick={handleAiSelection}>
            <Sparkles className="h-3.5 w-3.5" />
            AI Editing
          </Button>
        )}
      </div>

      {/* Find & Replace Bar */}
      {findOpen && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-secondary/40 px-3 py-2 no-print">
          <Input
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            placeholder="Cari teks..."
            className="h-8 w-44 text-xs"
          />
          <Input
            value={replaceQuery}
            onChange={(e) => setReplaceQuery(e.target.value)}
            placeholder="Ganti dengan..."
            className="h-8 w-44 text-xs"
          />
          <Button type="button" size="xs" onClick={handleReplaceAll}>
            Ganti Semua
          </Button>
          <Button type="button" size="icon" variant="ghost" className="h-7 w-7 ml-auto" onClick={() => setFindOpen(false)} aria-label="Tutup cari dan ganti">
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {/* Document Header Preview */}
      {headerText && (
        <div className="border-b border-dashed border-border/80 px-6 sm:px-10 py-2.5 text-right text-[11px] font-mono text-muted-foreground bg-surface/50">
          {headerText}
        </div>
      )}

      {/* Editorial Document Surface */}
      <EditorContent editor={editor} />

      {/* Document Footer Preview */}
      {footerText && (
        <div className="border-t border-dashed border-border/80 px-6 sm:px-10 py-2.5 text-center text-[11px] font-mono text-muted-foreground bg-surface/50">
          {footerText}
        </div>
      )}
    </div>
  );
}
