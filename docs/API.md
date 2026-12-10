# EduDoc AI — Cloud Functions API Reference

All endpoints are Firebase Callable Functions v2 deployed to region `asia-southeast2`. Every endpoint verifies `request.auth.uid` via Firebase Auth JWT.

## User Endpoints
| Function | Auth | Purpose |
| :--- | :--- | :--- |
| `healthCheck` | Public | Service health & registered module count |
| `generateDocument` | User | 11-step AI document generation for all 15 generator modules |
| `exportDocument` | User (Owner) | Renders & validates binary DOCX, PDF, XLSX, PPTX, HTML (supports `exportMode`: `default`, `questions_only`, `answer_key_only`, `full_with_explanations`) |
| `processReferenceDocument` | User (Owner) | Extracts text from PDF/DOCX/XLSX/TXT in Storage + generates AI summary & key topics |
| `chatTeachingAssistant` | User | Conversational AI Teaching Assistant with optional reference grounding & anti-hallucination guardrails |
| `refineDocumentText` | User | 9 inline AI editing actions (`improve_writing`, `rewrite`, `summarize`, `expand`, `fix_grammar`, `simplify`, `formalize`, `continue_writing`, `create_questions`) |
| `regenerateDocumentSection` | User (Owner) | Regenerates a single section of an existing document & creates a new `documentVersions` snapshot |
| `regenerateSingleQuestion` | User | Regenerates one individual question for Bank Soal |
| `deleteUserAccount` | User | Permanently deletes user Firestore data, Storage files, and Firebase Auth account (requires `"HAPUS AKUN"`) |

## Admin Endpoints (Verified `role === 'admin'` via Custom Claims / Admin SDK + Audited)
| Function | Purpose |
| :--- | :--- |
| `adminGetAnalytics` | Aggregated platform stats, Gemini token usage, user list, audit & error logs (zero private document reads) |
| `adminUpdateUser` | Activate/suspend user, update role (syncs Firebase Auth Custom Claims), update plan |
| `adminGetConfigs` | Fetch `systemSettings`, `aiConfigurations`, `promptTemplates`, public templates, education levels & subjects |
| `adminSaveAIConfiguration` | Dynamically update Gemini model/temperature/tokens per module or default |
| `adminSavePrompt` | Dynamically update generator role & pedagogical guidelines without code deploy |
| `adminSaveSettings` | Toggle Maintenance Mode, rate limits, and per-plan monthly usage limits |
