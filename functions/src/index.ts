import { onCall } from 'firebase-functions/v2/https';
import { MODULE_REGISTRY } from '@edudoc/shared';
import { FUNCTION_REGION, GEMINI_API_KEY } from './config/firebase.js';
import { requireAuthenticatedUser } from './middleware/security.js';
import { runDocumentGenerationEngine } from './engine/generationEngine.js';
import { processReferenceDocumentEngine } from './engine/referenceReader.js';
import {
  runRefineDocumentText,
  runRegenerateDocumentSection,
  runRegenerateSingleQuestion,
  runTeachingAssistantChat,
} from './engine/assistantEngine.js';
import { deleteUserAccountEngine } from './engine/accountService.js';
import { runDocumentExport } from './exporters/exportService.js';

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
