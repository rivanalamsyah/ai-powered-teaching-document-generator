# EduDoc AI — Gemini AI Integration & Cost Optimization

## 1. Provider Abstraction & Secret Management
- All Gemini calls run exclusively inside Firebase Cloud Functions via `IAIProvider` (`functions/src/ai/provider.ts`) and `GeminiAIProvider` (`functions/src/ai/geminiProvider.ts`) using the official `@google/genai` SDK.
- `GEMINI_API_KEY` is stored in Google Secret Manager via `defineSecret('GEMINI_API_KEY')` and NEVER exposed to `apps/web`.

## 2. Dynamic Configuration & Prompt Management
- Model selection (`gemini-2.5-flash` primary, `gemini-2.0-flash` fallback), `temperature`, `maxOutputTokens`, and `topP` are loaded dynamically from Firestore `aiConfigurations` with a 60-second in-memory cache.
- Admin prompt overrides are loaded from `promptTemplates/{moduleType}`, allowing prompt tuning without redeploying code.

## 3. Structured JSON Output & Validation
- Every generator requests `responseMimeType: 'application/json'` and validates output against strict Zod schemas (`MODULE_OUTPUT_SCHEMAS`).
- On minor schema mismatch, the engine performs one low-temperature (`0.2`) repair call before failing gracefully.

## 4. Cost & Privacy Controls
- Per-minute rate limits and per-plan monthly quotas are enforced before invoking Gemini.
- Reference context excerpts are truncated safely (`<= 12,000` chars) to control prompt token cost.
- Student Reports use client-side pseudonymization (`SISWA_01`, etc.) so student PII is never sent to Gemini AI.
