import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Bot,
  Copy,
  Edit3,
  FilePlus2,
  FileSearch,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import type {
  AssistantChatMessageItem,
  AssistantConversation,
  CurriculumCode,
  EducationLevelCode,
} from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { catalogService } from '@/services/catalogService';
import { assistantService } from '@/services/assistantService';
import { documentService } from '@/services/documentService';
import { ConfirmDialog, PageHeader } from '@/components/common/CommonUI';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const STARTER_PROMPTS = [
  'Berikan 3 ide aktivitas belajar kolaboratif untuk topik Perubahan Iklim kelas 8 SMP.',
  'Jelaskan konsep Turunan (Kalkulus) secara sederhana untuk siswa SMA dengan analogi sehari-hari.',
  'Sesuaikan penjelasan fotosintesis agar mudah dipahami anak kelas 4 SD.',
  'Buatkan 3 contoh soal kontekstual beserta pembahasannya tentang Hukum Newton II.',
];

export function TeachingAssistantPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { firebaseUser, userRecord, userProfile } = useAuthStore();
  const uid = firebaseUser?.uid;

  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AssistantChatMessageItem[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  // Context controls
  const [educationLevel, setEducationLevel] = useState<EducationLevelCode>(
    userProfile?.educationLevelCode || 'sma',
  );
  const [curriculum, setCurriculum] = useState<CurriculumCode>(
    userProfile?.curriculumPreference || 'kurikulum_merdeka',
  );
  const [subject, setSubject] = useState('');
  const [gradeLevel, setGradeLevel] = useState('');
  const [selectedRefIds, setSelectedRefIds] = useState<string[]>([]);

  // Rename / Delete dialogs
  const [renameTarget, setRenameTarget] = useState<AssistantConversation | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AssistantConversation | null>(null);

  const { data: conversations = [] } = useQuery({
    queryKey: ['assistantConversations', uid],
    queryFn: () => assistantService.listConversations(uid!),
    enabled: Boolean(uid),
  });

  const { data: references = [] } = useQuery({
    queryKey: ['references', uid],
    queryFn: () => catalogService.listReferences(uid!),
    enabled: Boolean(uid),
  });
  const readyRefs = references.filter((r) => r.status === 'ready');

  const selectConversation = (conv: AssistantConversation) => {
    setActiveConvId(conv.id);
    setMessages(conv.messages || []);
    if (conv.context?.educationLevel) setEducationLevel(conv.context.educationLevel);
    if (conv.context?.curriculum) setCurriculum(conv.context.curriculum);
    setSubject(conv.context?.subject || '');
    setGradeLevel(conv.context?.gradeLevel || '');
    setSelectedRefIds(conv.context?.referenceIds || []);
  };

  const startNewChat = () => {
    setActiveConvId(null);
    setMessages([]);
  };

  const toggleRef = (refId: string) => {
    setSelectedRefIds((prev) =>
      prev.includes(refId) ? prev.filter((x) => x !== refId) : [...prev, refId].slice(0, 3),
    );
  };

  const sendMessage = async (textToSend?: string, overrideBaseMessages?: AssistantChatMessageItem[]) => {
    const content = (textToSend ?? input).trim();
    if (!content || sending || !uid) return;

    const now = new Date().toISOString();
    const userMsg: AssistantChatMessageItem = {
      id: `m-${Date.now()}-u`,
      role: 'user',
      content,
      createdAt: now,
    };

    const base = overrideBaseMessages ?? messages;
    const nextWithUser = [...base, userMsg];
    setMessages(nextWithUser);
    if (!overrideBaseMessages) setInput('');
    setSending(true);

    const ctxObj = {
      educationLevel,
      curriculum,
      subject: subject || undefined,
      gradeLevel: gradeLevel || undefined,
      referenceIds: selectedRefIds.length > 0 ? selectedRefIds : undefined,
    };

    try {
      const res = await catalogService.chatWithAssistant({
        messages: nextWithUser.map((m) => ({ role: m.role, content: m.content })),
        context: ctxObj,
        language: 'id',
      });

      const assistantMsg: AssistantChatMessageItem = {
        id: `m-${Date.now()}-a`,
        role: 'assistant',
        content: res.reply,
        createdAt: new Date().toISOString(),
      };
      const finalMessages = [...nextWithUser, assistantMsg];
      setMessages(finalMessages);

      if (activeConvId) {
        await assistantService.updateMessages(activeConvId, finalMessages, ctxObj);
      } else {
        const created = await assistantService.createConversation({
          ownerId: uid,
          title: content.slice(0, 60),
          messages: finalMessages,
          context: ctxObj,
        });
        setActiveConvId(created.id);
      }
      queryClient.invalidateQueries({ queryKey: ['assistantConversations', uid] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menghubungi AI Teaching Assistant.');
    } finally {
      setSending(false);
    }
  };

  const handleRegenerateLast = async () => {
    const lastUserIdx = [...messages].reverse().findIndex((m) => m.role === 'user');
    if (lastUserIdx === -1) return;
    const actualIdx = messages.length - 1 - lastUserIdx;
    const lastUserContent = messages[actualIdx]!.content;
    const prior = messages.slice(0, actualIdx);
    await sendMessage(lastUserContent, prior);
  };

  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    toast.success('Respons disalin ke clipboard.');
  };

  const handleConvertToDocument = async (assistantText: string) => {
    if (!uid) return;
    try {
      const docTitle = `Catatan Asisten AI — ${subject || 'Pembelajaran'} (${new Date().toLocaleDateString('id-ID')})`;
      const docId = await documentService.createManualDocument({
        ownerId: uid,
        authorName: userRecord?.displayName || firebaseUser?.displayName || 'Pendidik',
        institutionName: userProfile?.institutionName || 'Satuan Pendidikan',
        moduleType: 'teaching-materials',
        title: docTitle,
        subject: subject || 'Umum',
        gradeLevel: gradeLevel || 'Umum',
        educationLevel,
        curriculum,
        topic: docTitle,
      });
      const htmlBody = `<h1>${docTitle}</h1><p>${assistantText
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\n/g, '<br />')}</p>`;
      await documentService.saveDocumentContent({
        documentId: docId,
        ownerId: uid,
        title: docTitle,
        htmlContent: htmlBody,
        currentVersion: 1,
        createVersionSnapshot: false,
      });
      toast.success('Respons berhasil dikonversi menjadi dokumen di Firestore!');
      navigate(`/documents/${docId}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengonversi menjadi dokumen.');
    }
  };

  const renameMutation = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => assistantService.renameConversation(id, title),
    onSuccess: () => {
      toast.success('Nama percakapan diperbarui.');
      setRenameTarget(null);
      queryClient.invalidateQueries({ queryKey: ['assistantConversations', uid] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => assistantService.deleteConversation(id),
    onSuccess: (_, id) => {
      toast.success('Percakapan dihapus.');
      if (activeConvId === id) startNewChat();
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['assistantConversations', uid] });
    },
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="AI Teaching Assistant"
        description="Asisten percakapan pedagogis dengan riwayat Firestore terisolasi, dukungan referensi unggahan, dan konversi langsung ke dokumen."
        actions={
          <Button onClick={startNewChat} size="sm">
            <MessageSquarePlus className="h-4 w-4" />
            Percakapan Baru
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-4">
        {/* Conversation History Sidebar */}
        <Card className="lg:col-span-1 flex flex-col max-h-[680px]">
          <div className="p-3 border-b border-border flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Riwayat Percakapan ({conversations.length})
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {conversations.length === 0 ? (
              <p className="p-3 text-xs text-muted-foreground text-center">
                Belum ada percakapan tersimpan.
              </p>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.id}
                  className={`group flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                    activeConvId === conv.id
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-muted text-foreground'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectConversation(conv)}
                    className="flex-1 text-left truncate cursor-pointer"
                  >
                    {conv.title}
                  </button>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setRenameTarget(conv);
                        setRenameValue(conv.title);
                      }}
                      className="p-1 rounded hover:bg-black/10 cursor-pointer"
                      title="Ubah Nama"
                    >
                      <Edit3 className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(conv)}
                      className="p-1 rounded hover:bg-black/10 cursor-pointer"
                      title="Hapus"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Main Chat Panel */}
        <div className="lg:col-span-3 space-y-3">
          {/* Context & Reference Picker */}
          <Card>
            <CardContent className="p-3.5 space-y-3">
              <div className="grid gap-2.5 sm:grid-cols-4">
                <Select value={educationLevel} onChange={(e) => setEducationLevel(e.target.value as EducationLevelCode)} className="h-9 text-xs">
                  <option value="sd">Jenjang: SD</option>
                  <option value="smp">Jenjang: SMP</option>
                  <option value="sma">Jenjang: SMA</option>
                  <option value="smk">Jenjang: SMK</option>
                  <option value="pt">Jenjang: PT</option>
                  <option value="kursus">Jenjang: Kursus</option>
                </Select>
                <Select value={curriculum} onChange={(e) => setCurriculum(e.target.value as CurriculumCode)} className="h-9 text-xs">
                  <option value="kurikulum_merdeka">Kurikulum Merdeka</option>
                  <option value="kurikulum_2013">Kurikulum 2013</option>
                  <option value="obe_pt">OBE PT</option>
                  <option value="custom">Kustom</option>
                </Select>
                <Input placeholder="Mata pelajaran..." value={subject} onChange={(e) => setSubject(e.target.value)} className="h-9 text-xs" />
                <Input placeholder="Kelas / Usia..." value={gradeLevel} onChange={(e) => setGradeLevel(e.target.value)} className="h-9 text-xs" />
              </div>

              {readyRefs.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border">
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <FileSearch className="h-3.5 w-3.5" /> Referensi:
                  </span>
                  {readyRefs.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => toggleRef(r.id)}
                      className={`px-2 py-0.5 rounded-full text-[11px] border cursor-pointer ${
                        selectedRefIds.includes(r.id)
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-card border-border hover:bg-muted'
                      }`}
                    >
                      {r.fileName}
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Messages Box */}
          <Card className="flex flex-col h-[530px]">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {messages.length === 0 ? (
                <div className="py-6 text-center space-y-4">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
                    <Bot className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">Mulai Percakapan dengan EduDoc AI</p>
                    <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
                      AI hanya merujuk pada referensi yang Anda unggah dan tidak mengarang regulasi resmi. Pilih contoh di bawah atau ketik pertanyaan Anda.
                    </p>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 max-w-2xl mx-auto text-left">
                    {STARTER_PROMPTS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => sendMessage(p)}
                        className="text-xs rounded-lg border border-border bg-card p-3 hover:bg-accent transition-colors cursor-pointer flex items-start gap-2"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                        <span>{p}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m, idx) => (
                  <div key={m.id || idx} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    {m.role === 'assistant' && (
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shrink-0">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}
                    <div className="max-w-[82%] space-y-1.5">
                      <div
                        className={`rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                          m.role === 'user'
                            ? 'bg-primary text-primary-foreground rounded-tr-xs'
                            : 'bg-muted text-foreground rounded-tl-xs'
                        }`}
                      >
                        {m.content}
                      </div>
                      {m.role === 'assistant' && (
                        <div className="flex flex-wrap items-center gap-1 pl-1">
                          <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px]" onClick={() => handleCopy(m.content)}>
                            <Copy className="h-3 w-3" /> Salin
                          </Button>
                          {idx === messages.length - 1 && (
                            <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px]" onClick={handleRegenerateLast} disabled={sending}>
                              <RefreshCw className="h-3 w-3" /> Regenerate
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px]" onClick={() => handleConvertToDocument(m.content)}>
                            <FilePlus2 className="h-3 w-3" /> Jadikan Dokumen
                          </Button>
                        </div>
                      )}
                    </div>
                    {m.role === 'user' && (
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-primary shrink-0">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                ))
              )}

              {sending && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  EduDoc AI sedang menyusun jawaban...
                </div>
              )}
            </div>

            {/* Composer */}
            <div className="border-t border-border p-3 flex gap-2">
              <Textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tanyakan ide aktivitas, penyederhanaan materi, penjelasan konsep, atau ringkasan referensi..."
                className="min-h-[48px] resize-none"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
              />
              <Button onClick={() => sendMessage()} disabled={sending || !input.trim()} className="self-end">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Rename Conversation Dialog */}
      <Dialog open={Boolean(renameTarget)} onOpenChange={(o) => !o && setRenameTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ubah Nama Percakapan</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Judul Percakapan</Label>
            <Input value={renameValue} onChange={(e) => setRenameValue(e.target.value)} autoFocus />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameTarget(null)}>Batal</Button>
            <Button
              disabled={!renameValue.trim() || renameMutation.isPending}
              onClick={() => renameTarget && renameMutation.mutate({ id: renameTarget.id, title: renameValue })}
            >
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Hapus Percakapan?"
        description={`Riwayat percakapan "${deleteTarget?.title}" akan dihapus permanen dari Firestore.`}
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}
