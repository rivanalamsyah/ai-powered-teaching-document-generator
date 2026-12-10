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
import { callBackend } from '@/services/backendClient';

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
    return callBackend<void, AdminAnalyticsResponse>('adminGetAnalytics');
  },

  async getConfigs(): Promise<AdminConfigsResponse> {
    return callBackend<void, AdminConfigsResponse>('adminGetConfigs');
  },

  async updateUser(payload: {
    targetUid: string;
    status?: 'active' | 'suspended';
    role?: UserRole;
    plan?: UserPlan;
    reason?: string;
  }) {
    return callBackend<typeof payload, { updated: boolean }>('adminUpdateUser', payload);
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
    return callBackend<typeof payload, { saved: boolean }>('adminSaveAIConfiguration', payload);
  },

  async savePromptTemplate(payload: {
    moduleType: GeneratorModuleId;
    roleInstruction: string;
    pedagogicalGuidelines: string;
    isActive: boolean;
  }) {
    return callBackend<typeof payload, { saved: boolean; version: number }>('adminSavePrompt', payload);
  },

  async saveSystemSettings(payload: {
    maintenanceMode: boolean;
    requestsPerMinute: number;
    requestsPerDay: number;
    freeMonthlyGenerations: number;
    proMonthlyGenerations: number;
    institutionMonthlyGenerations: number;
  }) {
    return callBackend<typeof payload, { saved: boolean }>('adminSaveSettings', payload);
  },
};
