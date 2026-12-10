import type {
  CurriculumCode,
  DocumentStatus,
  EducationLevelCode,
  EducatorType,
  ExportFormat,
  ModuleCategory,
  SupportedLanguage,
  UserPlan,
  UserRole,
} from '../constants/education.js';
import type { GeneratorModuleId, ModuleId } from '../constants/modules.js';

export type TimestampISO = string;

export interface BaseEntity {
  id: string;
  ownerId: string;
  createdBy?: string;
  status: string;
  createdAt: TimestampISO;
  updatedAt: TimestampISO;
  metadata: Record<string, unknown>;
}

// 1. users
export interface UserRecord extends BaseEntity {
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  plan: UserPlan;
  status: 'active' | 'suspended' | 'deleted';
  onboardingCompleted: boolean;
}

// 2. userProfiles
export interface UserProfile extends BaseEntity {
  educatorType?: EducatorType;
  institutionName: string;
  nipNuptk?: string;
  educationLevelCode: EducationLevelCode;
  defaultSubjects: string[];
  teachingClasses: string[];
  curriculumPreference: CurriculumCode;
  city?: string;
  signatureName: string;
  signatureTitle?: string;
  status: 'active';
}

// 3. userSettings
export interface UserSettings extends BaseEntity {
  theme: 'light' | 'dark' | 'system';
  language: SupportedLanguage;
  defaultExportFormat: ExportFormat;
  emailNotifications: boolean;
  autoSaveIntervalSec: number;
  favoriteTemplateIds: string[];
  status: 'active';
}

// Intermediate Document Model for consistent HTML / DOCX / PDF / XLSX / PPTX rendering
export interface DocumentIdentityBlock {
  institutionName: string;
  authorName: string;
  authorIdNumber?: string;
  educationLevel: string;
  subject: string;
  gradeLevel: string;
  curriculum: string;
  academicYear: string;
  semester?: string;
  topic: string;
  timeAllocation?: string;
}

export interface DocumentTable {
  caption?: string;
  headers: string[];
  rows: string[][];
}

export interface DocumentSection {
  id: string;
  heading: string;
  level: 1 | 2 | 3;
  paragraphs?: string[];
  bullets?: string[];
  numberedList?: string[];
  table?: DocumentTable;
  callout?: {
    title: string;
    content: string;
    tone?: 'info' | 'tip' | 'warning';
  };
}

export interface NormalizedDocumentModel {
  title: string;
  subtitle?: string;
  moduleType: GeneratorModuleId;
  requiresCover: boolean;
  identity: DocumentIdentityBlock;
  summary: string;
  sections: DocumentSection[];
  footerNote?: string;
  generatedAt: TimestampISO;
}

export interface DocumentExportArtifact {
  format: ExportFormat;
  storagePath: string;
  fileName: string;
  sizeBytes: number;
  exportedAt: TimestampISO;
}

export interface DocumentQualityIssue {
  sectionId: string;
  sectionHeading: string;
  severity: 'low' | 'medium' | 'high';
  dimension: string;
  description: string;
  suggestedFix: string;
}

export interface DocumentQualityReview {
  overallScore: number;
  grade: 'Sangat Baik' | 'Baik' | 'Perlu Perbaikan';
  dimensions: {
    completeness: number;
    consistency: number;
    alignmentWithObjectives: number;
    assessmentValidity: number;
    cognitiveDepth: number;
    logicalAccuracy: number;
    questionQuality: number;
    answerKeyAccuracy: number;
    timeAllocationConsistency: number;
  };
  strengths: string[];
  unverifiedClaims: string[];
  issues: DocumentQualityIssue[];
  reviewedAt: TimestampISO;
  modelUsed: string;
}

// 4. documents
export interface TeachingDocument extends BaseEntity {
  moduleType: GeneratorModuleId;
  category: ModuleCategory;
  title: string;
  summary: string;
  educationLevel: string;
  subject: string;
  gradeLevel: string;
  curriculum: string;
  topic: string;
  language: SupportedLanguage;
  structuredContent: Record<string, unknown>;
  normalizedModel: NormalizedDocumentModel;
  htmlContent: string;
  currentVersion: number;
  tags: string[];
  isFavorite: boolean;
  exports: Partial<Record<ExportFormat, DocumentExportArtifact>>;
  referenceIds: string[];
  qualityReview?: DocumentQualityReview;
  status: DocumentStatus;
}

// 5. documentVersions
export interface DocumentVersion extends BaseEntity {
  documentId: string;
  versionNumber: number;
  title: string;
  htmlContent: string;
  structuredContent: Record<string, unknown>;
  changeNote: string;
  status: 'active';
}

// 6. documentTemplates
export interface DocumentTemplate extends BaseEntity {
  isPublic: boolean;
  moduleType: GeneratorModuleId;
  category: ModuleCategory;
  name: string;
  description: string;
  educationLevelCode: EducationLevelCode | 'all';
  defaultValues: Record<string, unknown>;
  structurePreset: string[];
  usageCount: number;
  tags: string[];
  status: 'active' | 'archived';
}

// 7. generationHistory
export interface GenerationHistoryEntry extends BaseEntity {
  documentId?: string;
  jobId: string;
  moduleType: ModuleId;
  category: ModuleCategory;
  title: string;
  promptSummary: string;
  modelUsed: string;
  inputTokens: number;
  outputTokens: number;
  durationMs: number;
  status: 'success' | 'failed';
  errorMessage?: string;
}

// 8. generationJobs
export interface GenerationJob extends BaseEntity {
  moduleType: GeneratorModuleId;
  inputPayload: Record<string, unknown>;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  progress: number;
  resultDocumentId?: string;
  error?: string;
  startedAt: TimestampISO;
  completedAt?: TimestampISO;
}

// 9. subjects
export interface SubjectItem extends BaseEntity {
  name: string;
  code: string;
  educationLevelCodes: EducationLevelCode[];
  category: string;
  isActive: boolean;
  status: 'active' | 'inactive';
}

// 10. educationLevels
export interface EducationLevelItem extends BaseEntity {
  code: EducationLevelCode;
  name: string;
  shortName: string;
  grades: string[];
  curricula: CurriculumCode[];
  order: number;
  status: 'active';
}

// 11. curriculumReferences
export interface CurriculumReference extends BaseEntity {
  curriculum: CurriculumCode;
  educationLevelCode: EducationLevelCode;
  subjectCode: string;
  phaseOrGrade: string;
  title: string;
  cpOrKi: string;
  elements: Array<{
    name: string;
    description: string;
  }>;
  status: 'active';
}

// 12. uploadedReferences
export type ReferenceProvenance =
  | 'user_material'
  | 'official_reference'
  | 'ai_generated'
  | 'unverified';

export interface UploadedReference extends BaseEntity {
  fileName: string;
  category?: string;
  provenance?: ReferenceProvenance;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  extractedText: string;
  summary: string;
  keyTopics: string[];
  pageCount: number;
  status: 'uploading' | 'processing' | 'ready' | 'failed';
  errorMessage?: string;
}

// 13. usageStatistics
export interface UsageStatistics extends BaseEntity {
  period: string; // 'all-time' or 'YYYY-MM'
  totalDocuments: number;
  documentsByCategory: Partial<Record<ModuleCategory, number>>;
  documentsByModule: Partial<Record<ModuleId, number>>;
  aiGenerationsCount: number;
  aiTokensUsed: number;
  exportsCount: number;
  rateWindowStart?: TimestampISO;
  rateWindowCount?: number;
  status: 'active';
}

// 14. notifications
export interface NotificationItem extends BaseEntity {
  type: 'generation_done' | 'export_ready' | 'quota_warning' | 'reference_ready' | 'system';
  title: string;
  message: string;
  actionUrl?: string;
  isRead: boolean;
  status: 'active' | 'archived';
}

// 15. systemSettings
export interface SystemSettings extends BaseEntity {
  maintenanceMode: boolean;
  defaultQuotas: Record<UserPlan, {
    monthlyGenerations: number;
    maxReferences: number;
    maxUploadSizeMb: number;
  }>;
  rateLimits: {
    requestsPerMinute: number;
    requestsPerDay: number;
  };
  allowedUploadMimeTypes: string[];
  supportedLanguages: SupportedLanguage[];
  status: 'active';
}

// 16. aiConfigurations
export interface AIConfiguration extends BaseEntity {
  provider: 'gemini';
  model: string;
  fallbackModel: string;
  temperature: number;
  maxOutputTokens: number;
  topP: number;
  isActive: boolean;
  status: 'active';
}

// 17. questionBankItems (Reusable Individual Questions CRUD)
export interface QuestionBankItem extends BaseEntity {
  sourceDocumentId?: string;
  subject: string;
  educationLevel: string;
  gradeLevel: string;
  topic: string;
  category: string;
  questionType: string;
  difficulty: 'mudah' | 'sedang' | 'sulit';
  bloomLevel: 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6';
  competency: string;
  indicator: string;
  stimulus?: string;
  questionText: string;
  options: string[];
  answerKey: string;
  explanation: string;
  score: number;
  tags: string[];
  isVerifiedByTeacher: boolean;
  usageCount: number;
  status: 'active' | 'archived';
}

// 18. academicSchedules (Firestore Calendar, Weekly Schedule, Monthly Effective Weeks & Agendas)
export interface AcademicScheduleItem extends BaseEntity {
  academicYear: string;
  semester: 'Ganjil' | 'Genap';
  subject: string;
  gradeLevel: string;
  title: string;
  eventType: 'pembelajaran' | 'asesmen' | 'libur' | 'proyek_p5' | 'jurnal';
  date: string; // YYYY-MM-DD
  dayOfWeek: string; // Senin..Sabtu
  startTime: string; // 07:30
  endTime: string; // 09:00
  jpAllocation: number;
  notes?: string;
  isVerifiedByTeacher: boolean;
  status: 'planned' | 'completed' | 'rescheduled';
}

// 19. assistantConversations (Firestore isolated chat history per user)
export interface AssistantChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: TimestampISO;
}

export interface AssistantConversation extends BaseEntity {
  title: string;
  messages: AssistantChatMessageItem[];
  context: {
    educationLevel?: EducationLevelCode;
    subject?: string;
    gradeLevel?: string;
    curriculum?: CurriculumCode;
    referenceIds?: string[];
  };
  status: 'active' | 'archived';
}

// 20. promptTemplates (Admin-editable dynamic prompt overrides)
export interface PromptTemplateRecord extends BaseEntity {
  moduleType: GeneratorModuleId;
  roleInstruction: string;
  pedagogicalGuidelines: string;
  version: number;
  isActive: boolean;
  status: 'active' | 'archived';
}

// 21. adminAuditLogs (Immutable administrative audit trail)
export interface AdminAuditLog extends BaseEntity {
  adminUid: string;
  adminEmail: string;
  action: string;
  targetType: 'user' | 'ai_config' | 'prompt_template' | 'document_template' | 'education_ref' | 'system_settings';
  targetId: string;
  reason?: string;
  changes: Record<string, unknown>;
  status: 'recorded';
}

// 22. errorLogs (Centralized backend error monitoring)
export interface ErrorLogRecord extends BaseEntity {
  service: string;
  operation: string;
  severity: 'warning' | 'error' | 'critical';
  message: string;
  stackPreview?: string;
  actorUid?: string;
  status: 'open' | 'resolved';
}
