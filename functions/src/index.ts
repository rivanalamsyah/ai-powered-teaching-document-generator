import { onCall } from 'firebase-functions/v2/https';
import { MODULE_REGISTRY } from '@edudoc/shared';
import { FUNCTION_REGION, GEMINI_API_KEY } from './config/firebase.js';
import { requireAdminUser, requireAuthenticatedUser } from './middleware/security.js';
import { runDocumentGenerationEngine } from './engine/generationEngine.js';
import { processReferenceDocumentEngine } from './engine/referenceReader.js';
import {
  runRefineDocumentText,
  runRegenerateDocumentSection,
  runRegenerateSingleQuestion,
  runTeachingAssistantChat,
} from './engine/assistantEngine.js';
import { deleteUserAccountEngine } from './engine/accountService.js';
import {
  adminGetDashboardAnalytics,
  adminGetPlatformConfigs,
  adminSaveAIConfig,
  adminSavePromptTemplate,
  adminSaveSystemSettings,
  adminUpdateUserAccount,
} from './engine/adminService.js';
import { runDocumentExport } from './exporters/exportService.js';
import { runDocumentQualityReview } from './quality-engine/qualityReviewer.js';

export const healthCheck = onCall({ region: FUNCTION_REGION }, async () => {
  return {
    status: 'ok',
    service: 'edudoc-ai-functions',
    registeredModules: MODULE_REGISTRY.length,
    timestamp: new Date().toISOString(),
  };
});

export const generateDocument = onCall(
  {
    region: FUNCTION_REGION,
    secrets: [GEMINI_API_KEY],
    timeoutSeconds: 120,
    memory: '512MiB',
  },
  async (request) => {
    const ctx = await requireAuthenticatedUser(request);
    return runDocumentGenerationEngine({
      ctx,
      rawInput: request.data,
      geminiApiKey: GEMINI_API_KEY.value(),
    });
  },
);

export const exportDocument = onCall(
  {
    region: FUNCTION_REGION,
    timeoutSeconds: 120,
    memory: '1GiB',
  },
  async (request) => {
    const ctx = await requireAuthenticatedUser(request);
    return runDocumentExport({
      ctx,
      rawInput: request.data,
    });
  },
);

export const processReferenceDocument = onCall(
  {
    region: FUNCTION_REGION,
    secrets: [GEMINI_API_KEY],
    timeoutSeconds: 120,
    memory: '512MiB',
  },
  async (request) => {
    const ctx = await requireAuthenticatedUser(request);
    const referenceId = typeof request.data?.referenceId === 'string' ? request.data.referenceId : '';
    return processReferenceDocumentEngine({
      ctx,
      referenceId,
      geminiApiKey: GEMINI_API_KEY.value(),
    });
  },
);

export const chatTeachingAssistant = onCall(
  {
    region: FUNCTION_REGION,
    secrets: [GEMINI_API_KEY],
    timeoutSeconds: 90,
    memory: '512MiB',
  },
  async (request) => {
    const ctx = await requireAuthenticatedUser(request);
    return runTeachingAssistantChat({
      ctx,
      rawInput: request.data,
      geminiApiKey: GEMINI_API_KEY.value(),
    });
  },
);

export const refineDocumentText = onCall(
  {
    region: FUNCTION_REGION,
    secrets: [GEMINI_API_KEY],
    timeoutSeconds: 60,
    memory: '512MiB',
  },
  async (request) => {
    const ctx = await requireAuthenticatedUser(request);
    return runRefineDocumentText({
      ctx,
      rawInput: request.data,
      geminiApiKey: GEMINI_API_KEY.value(),
    });
  },
);

export const deleteUserAccount = onCall(
  {
    region: FUNCTION_REGION,
    timeoutSeconds: 120,
    memory: '512MiB',
  },
  async (request) => {
    const ctx = await requireAuthenticatedUser(request);
    const confirmationText =
      typeof request.data?.confirmationText === 'string' ? request.data.confirmationText : '';
    return deleteUserAccountEngine({ ctx, confirmationText });
  },
);

export const regenerateDocumentSection = onCall(
  {
    region: FUNCTION_REGION,
    secrets: [GEMINI_API_KEY],
    timeoutSeconds: 90,
    memory: '512MiB',
  },
  async (request) => {
    const ctx = await requireAuthenticatedUser(request);
    return runRegenerateDocumentSection({
      ctx,
      rawInput: request.data,
      geminiApiKey: GEMINI_API_KEY.value(),
    });
  },
);

export const regenerateSingleQuestion = onCall(
  {
    region: FUNCTION_REGION,
    secrets: [GEMINI_API_KEY],
    timeoutSeconds: 60,
    memory: '512MiB',
  },
  async (request) => {
    const ctx = await requireAuthenticatedUser(request);
    return runRegenerateSingleQuestion({
      ctx,
      rawInput: request.data,
      geminiApiKey: GEMINI_API_KEY.value(),
    });
  },
);

export const reviewDocumentQuality = onCall(
  {
    region: FUNCTION_REGION,
    secrets: [GEMINI_API_KEY],
    timeoutSeconds: 90,
    memory: '512MiB',
  },
  async (request) => {
    const ctx = await requireAuthenticatedUser(request);
    const documentId = typeof request.data?.documentId === 'string' ? request.data.documentId : '';
    return runDocumentQualityReview({
      ctx,
      documentId,
      geminiApiKey: GEMINI_API_KEY.value(),
    });
  },
);

// === ADMIN PANEL CALLABLE FUNCTIONS (Strict Admin RBAC + Audit Trail) ===

export const adminGetAnalytics = onCall({ region: FUNCTION_REGION }, async (request) => {
  const admin = await requireAdminUser(request);
  return adminGetDashboardAnalytics(admin);
});

export const adminUpdateUser = onCall({ region: FUNCTION_REGION }, async (request) => {
  const admin = await requireAdminUser(request);
  return adminUpdateUserAccount({
    admin,
    targetUid: String(request.data?.targetUid ?? ''),
    status: request.data?.status,
    role: request.data?.role,
    plan: request.data?.plan,
    reason: typeof request.data?.reason === 'string' ? request.data.reason : undefined,
  });
});

export const adminGetConfigs = onCall({ region: FUNCTION_REGION }, async (request) => {
  await requireAdminUser(request);
  return adminGetPlatformConfigs();
});

export const adminSaveAIConfiguration = onCall({ region: FUNCTION_REGION }, async (request) => {
  const admin = await requireAdminUser(request);
  return adminSaveAIConfig(admin, request.data);
});

export const adminSavePrompt = onCall({ region: FUNCTION_REGION }, async (request) => {
  const admin = await requireAdminUser(request);
  return adminSavePromptTemplate(admin, request.data);
});

export const adminSaveSettings = onCall({ region: FUNCTION_REGION }, async (request) => {
  const admin = await requireAdminUser(request);
  return adminSaveSystemSettings(admin, request.data);
});
