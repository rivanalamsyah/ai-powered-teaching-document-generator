import { httpsCallable } from 'firebase/functions';
import type {
  AdminAuditLog,
  AIConfiguration,
  DocumentTemplate,
  EducationLevelItem,
  ErrorLogRecord,
  GenerationHistoryEntry,
  GeneratorModuleId,
  PromptTemplateRecord,
  SubjectItem,
  SystemSettings,
  UserPlan,
  UserRecord,
  UserRole,
} from '@edudoc/shared';
import { functions } from '@/config/firebase';

export interface AdminAnalyticsResponse {
  overview: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    adminCount: number;
    totalDocuments: number;
    totalAiGenerations: number;
    totalTokensUsed: number;
    totalExports: number;
    failedGenerations: number;
    avgDurationMs: number;
  };
  docsByCategory: Record<string, number>;
  users: UserRecord[];
  recentHistory: GenerationHistoryEntry[];
  errorLogs: ErrorLogRecord[];
  auditLogs: AdminAuditLog[];
}

export interface AdminConfigsResponse {
  systemSettings: SystemSettings | null;
  aiConfigurations: AIConfiguration[];
  promptTemplates: PromptTemplateRecord[];
  documentTemplates: DocumentTemplate[];
  educationLevels: EducationLevelItem[];
  subjects: SubjectItem[];
}

export const adminService = {
  async getAnalytics(): Promise<AdminAnalyticsResponse> {
    const fn = httpsCallable<void, AdminAnalyticsResponse>(functions, 'adminGetAnalytics');
    return (await fn()).data;
  },

  async getConfigs(): Promise<AdminConfigsResponse> {
    const fn = httpsCallable<void, AdminConfigsResponse>(functions, 'adminGetConfigs');
    return (await fn()).data;
  },

  async updateUser(payload: {
    targetUid: string;
    status?: 'active' | 'suspended';
    role?: UserRole;
    plan?: UserPlan;
    reason?: string;
  }) {
    const fn = httpsCallable<typeof payload, { updated: boolean }>(functions, 'adminUpdateUser');
    return (await fn(payload)).data;
  },

  async saveAIConfig(payload: {
    configId: string;
    model: string;
    fallbackModel: string;
    temperature: number;
    maxOutputTokens: number;
    topP: number;
    isActive: boolean;
  }) {
    const fn = httpsCallable<typeof payload, { saved: boolean }>(functions, 'adminSaveAIConfiguration');
    return (await fn(payload)).data;
  },

  async savePromptTemplate(payload: {
    moduleType: GeneratorModuleId;
    roleInstruction: string;
    pedagogicalGuidelines: string;
    isActive: boolean;
  }) {
    const fn = httpsCallable<typeof payload, { saved: boolean; version: number }>(functions, 'adminSavePrompt');
    return (await fn(payload)).data;
  },

  async saveSystemSettings(payload: {
    maintenanceMode: boolean;
    requestsPerMinute: number;
    requestsPerDay: number;
    freeMonthlyGenerations: number;
    proMonthlyGenerations: number;
    institutionMonthlyGenerations: number;
  }) {
    const fn = httpsCallable<typeof payload, { saved: boolean }>(functions, 'adminSaveSettings');
    return (await fn(payload)).data;
  },
};
