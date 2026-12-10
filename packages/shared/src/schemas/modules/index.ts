import { z } from 'zod';
import type { GeneratorModuleId } from '../../constants/modules.js';
import {
  lessonPlannerInputSchema,
  lessonPlannerOutputSchema,
  modulAjarInputSchema,
  modulAjarOutputSchema,
  rppInputSchema,
  rppOutputSchema,
} from './planning.js';
import {
  lkpdInputSchema,
  lkpdOutputSchema,
  teachingMaterialsInputSchema,
  teachingMaterialsOutputSchema,
} from './materials.js';
import {
  assessmentInputSchema,
  assessmentOutputSchema,
  hotsQuestionsInputSchema,
  hotsQuestionsOutputSchema,
  questionBankInputSchema,
  questionBankOutputSchema,
  quizInputSchema,
  quizOutputSchema,
  rubricInputSchema,
  rubricOutputSchema,
} from './assessments.js';
import {
  academicPlannerInputSchema,
  academicPlannerOutputSchema,
  protaPromesInputSchema,
  protaPromesOutputSchema,
  remedialEnrichmentInputSchema,
  remedialEnrichmentOutputSchema,
  studentReportInputSchema,
  studentReportOutputSchema,
  teachingJournalInputSchema,
  teachingJournalOutputSchema,
} from './administration.js';

export * from './planning.js';
export * from './materials.js';
export * from './assessments.js';
export * from './administration.js';

export const MODULE_INPUT_SCHEMAS: Record<GeneratorModuleId, z.ZodTypeAny> = {
  'lesson-planner': lessonPlannerInputSchema,
  'modul-ajar': modulAjarInputSchema,
  rpp: rppInputSchema,
  lkpd: lkpdInputSchema,
  'teaching-materials': teachingMaterialsInputSchema,
  assessment: assessmentInputSchema,
  'question-bank': questionBankInputSchema,
  quiz: quizInputSchema,
  'hots-questions': hotsQuestionsInputSchema,
  rubric: rubricInputSchema,
  'academic-planner': academicPlannerInputSchema,
  'prota-promes': protaPromesInputSchema,
  'teaching-journal': teachingJournalInputSchema,
  'student-report': studentReportInputSchema,
  'remedial-enrichment': remedialEnrichmentInputSchema,
};

export const MODULE_OUTPUT_SCHEMAS: Record<GeneratorModuleId, z.ZodTypeAny> = {
  'lesson-planner': lessonPlannerOutputSchema,
  'modul-ajar': modulAjarOutputSchema,
  rpp: rppOutputSchema,
  lkpd: lkpdOutputSchema,
  'teaching-materials': teachingMaterialsOutputSchema,
  assessment: assessmentOutputSchema,
  'question-bank': questionBankOutputSchema,
  quiz: quizOutputSchema,
  'hots-questions': hotsQuestionsOutputSchema,
  rubric: rubricOutputSchema,
  'academic-planner': academicPlannerOutputSchema,
  'prota-promes': protaPromesOutputSchema,
  'teaching-journal': teachingJournalOutputSchema,
  'student-report': studentReportOutputSchema,
  'remedial-enrichment': remedialEnrichmentOutputSchema,
};

export const generateDocumentRequestSchema = z.object({
  moduleType: z.enum([
    'lesson-planner',
    'modul-ajar',
    'rpp',
    'lkpd',
    'teaching-materials',
    'assessment',
    'question-bank',
    'quiz',
    'hots-questions',
    'rubric',
    'academic-planner',
    'prota-promes',
    'teaching-journal',
    'student-report',
    'remedial-enrichment',
  ]),
  payload: z.record(z.unknown()),
});

export type GenerateDocumentRequest = z.infer<typeof generateDocumentRequestSchema>;
