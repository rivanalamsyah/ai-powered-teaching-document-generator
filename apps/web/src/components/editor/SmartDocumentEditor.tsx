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
  List,
  ListOrdered,
  ListTodo,
  Redo,
  Replace,
  Scissors,
  Sparkles,
  Table as TableIcon,
  Underline as UnderlineIcon,
  Undo,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

// Custom Image Extension (zero extra dependency)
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
        class: 'max-w-full rounded-lg border border-border my-3 mx-auto block',
      }),
    ];
  },
});

// Custom Page Break Extension for print & export clarity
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
          'my-6 border-t-2 border-dashed border-primary/40 text-center text-[11px] text-muted-foreground pt-1 select-none',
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
        class: 'edudoc-prose min-h-[540px] p-6 sm:p-8 focus:outline-none',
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

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      {/* Main Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/40 p-2 no-print">
        <Button type="button" size="icon" variant={editor.isActive('bold') ? 'secondary' : 'ghost'} onClick={() => editor.chain().focus().toggleBold().run()} title="Tebal">
          <Bold className="h-4 w-4" />
        </Button>
        <Button type="button" size="icon" variant={editor.isActive('italic') ? 'secondary' : 'ghost'} onClick={() => editor.chain().focus().toggleItalic().run()} title="Miring">
          <Italic className="h-4 w-4" />
        </Button>
        <Button type="button" size="icon" variant={editor.isActive('underline') ? 'secondary' : 'ghost'} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Garis Bawah">
          <UnderlineIcon className="h-4 w-4" />
        </Button>
        <Button type="button" size="icon" variant={editor.isActive('highlight') ? 'secondary' : 'ghost'} onClick={() => editor.chain().focus().toggleHighlight().run()} title="Sorot">
          <Highlighter className="h-4 w-4" />
        </Button>

        <span className="h-5 w-px bg-border mx-1" />

        <Button type="button" size="icon" variant={editor.isActive('heading', { level: 1 }) ? 'secondary' : 'ghost'} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="Heading 1">
          <Heading1 className="h-4 w-4" />
        </Button>
        <Button type="button" size="icon" variant={editor.isActive('heading', { level: 2 }) ? 'secondary' : 'ghost'} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="Heading 2">
          <Heading2 className="h-4 w-4" />
        </Button>
        <Button type="button" size="icon" variant={editor.isActive('heading', { level: 3 }) ? 'secondary' : 'ghost'} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} title="Heading 3">
          <Heading3 className="h-4 w-4" />
        </Button>

        <span className="h-5 w-px bg-border mx-1" />

        <Button type="button" size="icon" variant={editor.isActive('bulletList') ? 'secondary' : 'ghost'} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Daftar Poin">
          <List className="h-4 w-4" />
        </Button>
        <Button type="button" size="icon" variant={editor.isActive('orderedList') ? 'secondary' : 'ghost'} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Daftar Bernomor">
          <ListOrdered className="h-4 w-4" />
        </Button>
        <Button type="button" size="icon" variant={editor.isActive('taskList') ? 'secondary' : 'ghost'} onClick={() => editor.chain().focus().toggleTaskList().run()} title="Checklist">
          <ListTodo className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
          title="Sisipkan Tabel 3x3"
        >
          <TableIcon className="h-4 w-4" />
        </Button>
        <Button type="button" size="icon" variant="ghost" onClick={handleInsertImage} title="Sisipkan Gambar">
          <ImagePlus className="h-4 w-4" />
        </Button>
        <Button type="button" size="icon" variant="ghost" onClick={handleInsertPageBreak} title="Sisipkan Pemisah Halaman (Page Break)">
          <Scissors className="h-4 w-4" />
        </Button>

        <span className="h-5 w-px bg-border mx-1" />

        <Button type="button" size="icon" variant="ghost" onClick={() => editor.chain().focus().setTextAlign('left').run()} title="Rata Kiri">
          <AlignLeft className="h-4 w-4" />
        </Button>
        <Button type="button" size="icon" variant="ghost" onClick={() => editor.chain().focus().setTextAlign('center').run()} title="Rata Tengah">
          <AlignCenter className="h-4 w-4" />
        </Button>
        <Button type="button" size="icon" variant="ghost" onClick={() => editor.chain().focus().setTextAlign('right').run()} title="Rata Kanan">
          <AlignRight className="h-4 w-4" />
        </Button>

        <span className="h-5 w-px bg-border mx-1" />

        <Button type="button" size="icon" variant="ghost" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} title="Undo">
          <Undo className="h-4 w-4" />
        </Button>
        <Button type="button" size="icon" variant="ghost" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} title="Redo">
          <Redo className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant={findOpen ? 'secondary' : 'ghost'}
          onClick={() => setFindOpen((o) => !o)}
          title="Cari & Ganti (Find & Replace)"
        >
          <Replace className="h-4 w-4" />
        </Button>

        {onRequestAIRefine && (
          <Button type="button" size="sm" variant="secondary" className="ml-auto" onClick={handleAiSelection}>
            <Sparkles className="h-3.5 w-3.5" />
            AI Editing
          </Button>
        )}
      </div>

      {/* Find & Replace Bar */}
      {findOpen && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-secondary/30 px-3 py-2 no-print">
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
          <Button type="button" size="sm" variant="default" className="h-8 text-xs" onClick={handleReplaceAll}>
            Ganti Semua
          </Button>
          <Button type="button" size="icon" variant="ghost" className="h-8 w-8 ml-auto" onClick={() => setFindOpen(false)}>
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {/* Document Header Preview */}
      {headerText && (
        <div className="border-b border-dashed border-border px-6 sm:px-8 py-2 text-right text-xs text-muted-foreground bg-muted/20">
          Header: {headerText}
        </div>
      )}

      {/* Editor Surface */}
      <EditorContent editor={editor} />

      {/* Document Footer Preview */}
      {footerText && (
        <div className="border-t border-dashed border-border px-6 sm:px-8 py-2 text-center text-xs text-muted-foreground bg-muted/20">
          Footer: {footerText}
        </div>
      )}
    </div>
  );
}
