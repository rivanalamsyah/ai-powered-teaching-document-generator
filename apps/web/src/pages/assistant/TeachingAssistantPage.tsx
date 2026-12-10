import { useState } from 'react';
import { toast } from 'sonner';
import { Bot, Loader2, Send, Sparkles, User } from 'lucide-react';
import type { CurriculumCode, EducationLevelCode } from '@edudoc/shared';
import { useAuthStore } from '@/stores/authStore';
import { catalogService } from '@/services/catalogService';
import { PageHeader } from '@/components/common/CommonUI';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label, Select, Textarea } from '@/components/ui/input';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const STARTER_PROMPTS = [
  'Berikan 3 ide aktivitas apersepsi yang menarik untuk pelajaran Matematika kelas 10 tentang Eksponen.',
  'Bagaimana strategi diferensiasi untuk kelas yang memiliki kesenjangan kemampuan membaca yang lebar?',
  'Buatkan contoh pertanyaan pemantik HOTS untuk materi Perubahan Iklim jenjang SMP.',
];

export function TeachingAssistantPage() {
  const { userProfile } = useAuthStore();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Halo! Saya EduDoc AI Teaching Assistant. Ceritakan mata pelajaran, topik, atau tantangan kelas Anda hari ini — saya siap membantu merancang strategi mengajar, diferensiasi, ice breaker, hingga asesmen.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const [educationLevel, setEducationLevel] = useState<EducationLevelCode>(
    userProfile?.educationLevelCode || 'sma',
  );
  const [curriculum, setCurriculum] = useState<CurriculumCode>(
    userProfile?.curriculumPreference || 'kurikulum_merdeka',
  );
  const [subject, setSubject] = useState('');
  const [gradeLevel, setGradeLevel] = useState('');

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || sending) return;

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content }];
    setMessages(nextMessages);
    setInput('');
    setSending(true);

    try {
      const res = await catalogService.chatWithAssistant({
        messages: nextMessages,
        context: {
          educationLevel,
          curriculum,
          subject: subject || undefined,
          gradeLevel: gradeLevel || undefined,
        },
        language: 'id',
      });
      setMessages([...nextMessages, { role: 'assistant', content: res.reply }]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menghubungi AI Teaching Assistant.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <PageHeader
        title="AI Teaching Assistant"
        description="Co-pilot pedagogis untuk brainstorming metode mengajar, manajemen kelas, dan inovasi pembelajaran."
      />

      {/* Context Bar */}
      <Card className="mb-4">
        <CardContent className="p-4 grid gap-3 sm:grid-cols-4">
          <div className="space-y-1">
            <Label className="text-xs">Jenjang</Label>
            <Select value={educationLevel} onChange={(e) => setEducationLevel(e.target.value as EducationLevelCode)}>
              <option value="sd">SD</option>
              <option value="smp">SMP</option>
              <option value="sma">SMA</option>
              <option value="smk">SMK</option>
              <option value="pt">Perguruan Tinggi</option>
              <option value="kursus">Kursus</option>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Kurikulum</Label>
            <Select value={curriculum} onChange={(e) => setCurriculum(e.target.value as CurriculumCode)}>
              <option value="kurikulum_merdeka">Kurikulum Merdeka</option>
              <option value="kurikulum_2013">Kurikulum 2013</option>
              <option value="obe_pt">OBE Perguruan Tinggi</option>
              <option value="custom">Kustom</option>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Mata Pelajaran</Label>
            <Input placeholder="Opsional" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Kelas / Semester</Label>
            <Input placeholder="Opsional" value={gradeLevel} onChange={(e) => setGradeLevel(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      {/* Chat Thread */}
      <Card className="flex flex-col h-[560px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {m.role === 'assistant' && (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shrink-0">
                  <Bot className="h-4 w-4" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-primary text-primary-foreground rounded-tr-xs'
                    : 'bg-muted text-foreground rounded-tl-xs'
                }`}
              >
                {m.content}
              </div>
              {m.role === 'user' && (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-primary shrink-0">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}
          {sending && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              Asisten AI sedang menyusun jawaban...
            </div>
          )}
        </div>

        {/* Starter Prompts */}
        {messages.length <= 1 && (
          <div className="px-5 pb-3 flex flex-wrap gap-2">
            {STARTER_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => sendMessage(p)}
                className="text-xs text-left rounded-lg border border-border bg-card px-3 py-1.5 hover:bg-accent transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <Sparkles className="h-3 w-3 text-primary shrink-0" />
                <span className="line-clamp-1">{p}</span>
              </button>
            ))}
          </div>
        )}

        {/* Composer */}
        <div className="border-t border-border p-3 flex gap-2">
          <Textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tanyakan strategi mengajar, ide proyek, atau solusi kendala kelas..."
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
  );
}
