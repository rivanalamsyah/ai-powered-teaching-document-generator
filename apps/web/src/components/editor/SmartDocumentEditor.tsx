import { useEffect } from 'react';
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
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  ListTodo,
  Redo,
  Sparkles,
  Table as TableIcon,
  Underline as UnderlineIcon,
  Undo,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SmartDocumentEditorProps {
  content: string;
  onChange: (html: string) => void;
  onRequestAIRefine?: (selectedText: string) => void;
}

export function SmartDocumentEditor({
  content,
  onChange,
  onRequestAIRefine,
}: SmartDocumentEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Highlight,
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

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      {/* Toolbar */}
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

        {onRequestAIRefine && (
          <Button type="button" size="sm" variant="secondary" className="ml-auto" onClick={handleAiSelection}>
            <Sparkles className="h-3.5 w-3.5" />
            Sempurnakan dengan AI
          </Button>
        )}
      </div>

      {/* Editor Surface */}
      <EditorContent editor={editor} />
    </div>
  );
}
