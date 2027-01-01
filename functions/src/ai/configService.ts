import type { AIConfiguration } from '@edudoc/shared';
import { adminDb } from '../config/firebase.js';
import type { AIModelConfig } from './provider.js';

const DEFAULT_AI_CONFIG: AIModelConfig = {
  provider: 'gemini',
  model: 'gemini-3.8-flash',
  fallbackModel: 'gemini-3-flash-preview',
  temperature: 0.5,
  maxOutputTokens: 8192,
  topP: 0.92,
};

interface CachedConfig {
  value: AIModelConfig;
  expiresAt: number;
}

const cache = new Map<string, CachedConfig>();
const CACHE_TTL_MS = 60_000;

export async function getAIConfigForModule(moduleKey: string): Promise<AIModelConfig> {
  const now = Date.now();
  const cached = cache.get(moduleKey);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  try {
    const specificSnap = await adminDb.collection('aiConfigurations').doc(moduleKey).get();
    if (specificSnap.exists) {
      const data = specificSnap.data() as Partial<AIConfiguration>;
      if (data.isActive !== false && data.model) {
        const resolved: AIModelConfig = {
          provider: 'gemini',
          model: data.model,
          fallbackModel: data.fallbackModel ?? DEFAULT_AI_CONFIG.fallbackModel,
          temperature: data.temperature ?? DEFAULT_AI_CONFIG.temperature,
          maxOutputTokens: data.maxOutputTokens ?? DEFAULT_AI_CONFIG.maxOutputTokens,
          topP: data.topP ?? DEFAULT_AI_CONFIG.topP,
        };
        cache.set(moduleKey, { value: resolved, expiresAt: now + CACHE_TTL_MS });
        return resolved;
      }
    }

    const defaultSnap = await adminDb.collection('aiConfigurations').doc('default').get();
    if (defaultSnap.exists) {
      const data = defaultSnap.data() as Partial<AIConfiguration>;
      const resolved: AIModelConfig = {
        provider: 'gemini',
        model: data.model ?? DEFAULT_AI_CONFIG.model,
        fallbackModel: data.fallbackModel ?? DEFAULT_AI_CONFIG.fallbackModel,
        temperature: data.temperature ?? DEFAULT_AI_CONFIG.temperature,
        maxOutputTokens: data.maxOutputTokens ?? DEFAULT_AI_CONFIG.maxOutputTokens,
        topP: data.topP ?? DEFAULT_AI_CONFIG.topP,
      };
      cache.set(moduleKey, { value: resolved, expiresAt: now + CACHE_TTL_MS });
      return resolved;
    }
  } catch {
    // Fall back safely if Firestore config is unavailable
  }

  return DEFAULT_AI_CONFIG;
}
