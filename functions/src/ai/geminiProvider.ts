import { GoogleGenAI } from '@google/genai';
import { HttpsError } from 'firebase-functions/v2/https';
import type { AIChatRequest, AIStructuredRequest, AITextResponse, IAIProvider } from './provider.js';

export class GeminiAIProvider implements IAIProvider {
  private readonly client: GoogleGenAI;

  constructor(apiKey: string) {
    if (!apiKey || apiKey.trim().length === 0) {
      throw new HttpsError(
        'failed-precondition',
        'GEMINI_API_KEY belum dikonfigurasi pada Firebase Functions Secrets.',
      );
    }
    this.client = new GoogleGenAI({ apiKey });
  }

  private async runWithFallback(
    primaryModel: string,
    fallbackModel: string,
    runner: (model: string) => Promise<AITextResponse>,
  ): Promise<AITextResponse> {
    try {
      return await runner(primaryModel);
    } catch (primaryErr) {
      if (fallbackModel && fallbackModel !== primaryModel) {
        try {
          return await runner(fallbackModel);
        } catch (fallbackErr) {
          throw fallbackErr;
        }
      }
      throw primaryErr;
    }
  }

  async generateStructuredJson(request: AIStructuredRequest): Promise<AITextResponse> {
    return this.runWithFallback(request.config.model, request.config.fallbackModel, async (model) => {
      const response = await this.client.models.generateContent({
        model,
        contents: request.prompt,
        config: {
          systemInstruction: request.systemInstruction,
          responseMimeType: 'application/json',
          temperature: request.config.temperature,
          maxOutputTokens: request.config.maxOutputTokens,
          topP: request.config.topP,
        },
      });

      const text = response.text ?? '';
      return {
        text,
        modelUsed: model,
        inputTokens: response.usageMetadata?.promptTokenCount ?? 0,
        outputTokens: response.usageMetadata?.candidatesTokenCount ?? 0,
      };
    });
  }

  async generateText(request: AIStructuredRequest): Promise<AITextResponse> {
    return this.runWithFallback(request.config.model, request.config.fallbackModel, async (model) => {
      const response = await this.client.models.generateContent({
        model,
        contents: request.prompt,
        config: {
          systemInstruction: request.systemInstruction,
          temperature: request.config.temperature,
          maxOutputTokens: request.config.maxOutputTokens,
          topP: request.config.topP,
        },
      });

      return {
        text: response.text ?? '',
        modelUsed: model,
        inputTokens: response.usageMetadata?.promptTokenCount ?? 0,
        outputTokens: response.usageMetadata?.candidatesTokenCount ?? 0,
      };
    });
  }

  async chat(request: AIChatRequest): Promise<AITextResponse> {
    return this.runWithFallback(request.config.model, request.config.fallbackModel, async (model) => {
      const contents = request.messages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

      const response = await this.client.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: request.systemInstruction,
          temperature: request.config.temperature,
          maxOutputTokens: request.config.maxOutputTokens,
          topP: request.config.topP,
        },
      });

      return {
        text: response.text ?? '',
        modelUsed: model,
        inputTokens: response.usageMetadata?.promptTokenCount ?? 0,
        outputTokens: response.usageMetadata?.candidatesTokenCount ?? 0,
      };
    });
  }
}

export function createAIProvider(apiKey: string): IAIProvider {
  return new GeminiAIProvider(apiKey);
}
