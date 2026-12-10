export interface AIModelConfig {
  provider: 'gemini';
  model: string;
  fallbackModel: string;
  temperature: number;
  maxOutputTokens: number;
  topP: number;
}

export interface AIStructuredRequest {
  systemInstruction: string;
  prompt: string;
  config: AIModelConfig;
}

export interface AITextResponse {
  text: string;
  modelUsed: string;
  inputTokens: number;
  outputTokens: number;
}

export interface AIChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AIChatRequest {
  systemInstruction: string;
  messages: AIChatMessage[];
  config: AIModelConfig;
}

export interface IAIProvider {
  generateStructuredJson(request: AIStructuredRequest): Promise<AITextResponse>;
  generateText(request: AIStructuredRequest): Promise<AITextResponse>;
  chat(request: AIChatRequest): Promise<AITextResponse>;
}
