import { z } from 'zod';
import {
  CURRICULUM_CODES,
  DOCUMENT_STATUSES,
  EDUCATION_LEVEL_CODES,
  EXPORT_FORMATS,
  SUPPORTED_LANGUAGES,
} from '../constants/education.js';

export const educationIdentityInputSchema = z.object({
  institutionName: z.string().trim().min(2, 'Nama satuan pendidikan wajib diisi').max(150),
  authorName: z.string().trim().min(2, 'Nama pendidik wajib diisi').max(120),
  authorIdNumber: z.string().trim().max(50).optional().default(''),
  educationLevel: z.enum(EDUCATION_LEVEL_CODES),
  subject: z.string().trim().min(2, 'Mata pelajaran/mata kuliah wajib diisi').max(120),
  gradeLevel: z.string().trim().min(1, 'Kelas/fase/semester wajib diisi').max(60),
  curriculum: z.enum(CURRICULUM_CODES).default('kurikulum_merdeka'),
  academicYear: z.string().trim().min(4, 'Tahun ajaran wajib diisi').max(30).default('2026/2027'),
  semester: z.enum(['Ganjil', 'Genap', 'Tahunan']).default('Ganjil'),
  topic: z.string().trim().min(3, 'Topik/materi pembelajaran wajib diisi').max(250),
  timeAllocation: z.string().trim().max(80).default('2 x 45 menit'),
  language: z.enum(SUPPORTED_LANGUAGES).default('id'),
  additionalNotes: z.string().trim().max(1500).optional().default(''),
  referenceIds: z.array(z.string().min(1)).max(5).optional().default([]),
});

export type EducationIdentityInput = z.infer<typeof educationIdentityInputSchema>;

export const EXPORT_MODES = [
  'default',
  'questions_only',
  'answer_key_only',
  'full_with_explanations',
] as const;
export type ExportMode = (typeof EXPORT_MODES)[number];

export const exportRequestSchema = z.object({
  documentId: z.string().min(1),
  format: z.enum(EXPORT_FORMATS),
  exportMode: z.enum(EXPORT_MODES).optional().default('default'),
});

export type ExportRequest = z.infer<typeof exportRequestSchema>;

export const regenerateSingleQuestionSchema = z.object({
  subject: z.string().min(1),
  topic: z.string().min(1),
  gradeLevel: z.string().min(1),
  questionType: z.string().min(1),
  difficulty: z.enum(['mudah', 'sedang', 'sulit']).default('sedang'),
  bloomLevel: z.enum(['C1', 'C2', 'C3', 'C4', 'C5', 'C6']).default('C4'),
  currentQuestion: z.string().min(3),
  customInstruction: z.string().max(500).optional().default(''),
});

export type RegenerateSingleQuestionInput = z.infer<typeof regenerateSingleQuestionSchema>;

export const documentUpdateSchema = z.object({
  documentId: z.string().min(1),
  title: z.string().trim().min(2).max(200).optional(),
  htmlContent: z.string().min(1).optional(),
  status: z.enum(DOCUMENT_STATUSES).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(15).optional(),
  isFavorite: z.boolean().optional(),
  changeNote: z.string().trim().max(200).optional(),
});

export type DocumentUpdateInput = z.infer<typeof documentUpdateSchema>;

export const aiTextRefineSchema = z.object({
  documentId: z.string().min(1),
  selectedText: z.string().trim().min(5, 'Pilih minimal 5 karakter teks').max(6000),
  action: z.enum([
    'improve_writing',
    'rewrite',
    'summarize',
    'expand',
    'fix_grammar',
    'simplify',
    'formalize',
    'continue_writing',
    'create_questions',
  ]),
  customInstruction: z.string().trim().max(500).optional(),
  language: z.enum(SUPPORTED_LANGUAGES).default('id'),
});

export type AITextRefineInput = z.infer<typeof aiTextRefineSchema>;

export const regenerateSectionSchema = z.object({
  documentId: z.string().min(1),
  sectionId: z.string().min(1),
  customInstruction: z.string().trim().max(800).optional().default(''),
});

export type RegenerateSectionInput = z.infer<typeof regenerateSectionSchema>;

export const assistantChatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(6000),
      }),
    )
    .min(1)
    .max(30),
  context: z
    .object({
      educationLevel: z.enum(EDUCATION_LEVEL_CODES).optional(),
      subject: z.string().trim().max(120).optional(),
      gradeLevel: z.string().trim().max(60).optional(),
      curriculum: z.enum(CURRICULUM_CODES).optional(),
      referenceIds: z.array(z.string()).max(3).optional(),
    })
    .optional(),
  language: z.enum(SUPPORTED_LANGUAGES).default('id'),
});

export type AssistantChatInput = z.infer<typeof assistantChatSchema>;
