# EduDoc AI — System Architecture

## 1. Monorepo Layout
- `packages/shared` (`@edudoc/shared`): Single source of truth for TypeScript domain types (22 Firestore collections), 20-module registry, Zod input & structured output schemas for all 15 generators, intermediate `NormalizedDocumentModel`, and semantic HTML renderer.
- `apps/web` (`@edudoc/web`): React 19 + TypeScript (`strict: true`) + Vite + Tailwind CSS v4 + Radix/shadcn UI + React Router v7 + TanStack Query v5 + Zustand + Tiptap Rich Text Editor + Firebase Client SDK (Auth, Firestore, Storage, Functions, App Check, Analytics).
- `functions` (`@edudoc/functions`): Firebase Cloud Functions v2 (Node 22, region `asia-southeast2`) + Firebase Admin SDK + `@google/genai` (official Google Gen AI SDK) + Multi-format Document Exporters (`docx`, `pdfmake`, `exceljs`, `pptxgenjs`) + Reference Extractor (`pdf-parse`, `mammoth`, `exceljs`).

## 2. Core Data Flow
1. **Authentication**: Firebase Auth (Email/Password + Google Sign-In) issues signed JWTs. Backend verifies `request.auth.uid` and Custom Claims (`role: 'admin' | 'user'`); client-supplied `userId` or `role` is never trusted.
2. **Document Generation Pipeline (11 steps)**: Zod frontend validation → Callable Function → Auth/RBAC + Rate Limit + Monthly Quota Guard → `generationJobs` record → Load owner-verified `uploadedReferences` & dynamic `aiConfigurations`/`promptTemplates` → Gemini Structured JSON call → Zod output validation (+ 1 repair retry) → `normalizeModuleOutput` → Atomic Firestore batch (`documents`, `documentVersions` v1, `generationHistory`, `notifications`) → Increment aggregated `usageStatistics`.
3. **Export Pipeline**: Reads `documents/{id}` (owner-only!) → Applies export mode filter (`questions_only`, `answer_key_only`, `full_with_explanations`) → Renders real binary buffer (DOCX/PDF/XLSX/PPTX/HTML) → Validates binary magic bytes (`PK` / `%PDF`) → Saves to Firebase Storage `users/{uid}/exports/{docId}/` → Returns download URL.
