# EduDoc AI — Firestore Database Schema & Indexing

All collections include `ownerId`, `createdBy`, `status`, `createdAt`, `updatedAt`, and `metadata`.

## Collections (22)
1. `users/{uid}` — Core account record (`email`, `displayName`, `photoURL`, `role`: `user|admin`, `plan`: `free|pro|institution`, `status`). Role & plan are immutable from client.
2. `userProfiles/{uid}` — Educator identity (institution, NIP/NUPTK, education level, curriculum preference, signature). Private to owner.
3. `userSettings/{uid}` — Theme, language, default export format, auto-save interval, `favoriteTemplateIds`. Private to owner.
4. `documents/{docId}` — Teaching documents (`moduleType`, `category`, `structuredContent`, `normalizedModel`, `htmlContent`, `currentVersion`, `exports`, `status`). **Strictly Owner-Only.**
5. `documentVersions/{versionId}` — Immutable version snapshots (`documentId`, `versionNumber`, `htmlContent`, `changeNote`). **Strictly Owner-Only.**
6. `documentTemplates/{tplId}` — Public system templates & private user custom templates.
7. `generationHistory/{id}` — Backend-written AI run logs (`modelUsed`, `inputTokens`, `outputTokens`, `durationMs`, `status`).
8. `generationJobs/{jobId}` — Backend-written job progress tracker.
9. `subjects/{slug}` — Dynamic subjects catalog.
10. `educationLevels/{slug}` — Dynamic education levels (`sd`, `smp`, `sma`, `smk`, `pt`, `kursus`).
11. `curriculumReferences/{id}` — Dynamic CP/KI curriculum reference data.
12. `uploadedReferences/{refId}` — User uploaded PDF/DOCX/XLSX/TXT metadata, extracted text, AI summary, key topics. **Strictly Owner-Only.**
13. `usageStatistics/{uid}` & `{uid}_{YYYY-MM}` — Aggregated counters (`totalDocuments`, `documentsByCategory`, `aiGenerationsCount`, `aiTokensUsed`, `exportsCount`) updated via `FieldValue.increment()` to minimize Dashboard reads (2 reads instead of full collection scans).
14. `notifications/{id}` — User notifications (`generation_done`, `reference_ready`, etc.).
15. `systemSettings/global` — Maintenance mode, per-plan quotas, rate limits, allowed MIME types.
16. `aiConfigurations/{moduleType|default}` — Dynamic Gemini model, fallback, temperature, maxOutputTokens.
17. `questionBankItems/{id}` — Reusable individual questions with teacher verification flag (`isVerifiedByTeacher`). **Strictly Owner-Only.**
18. `academicSchedules/{id}` — Academic planner calendar, weekly schedules, and agendas. **Strictly Owner-Only.**
19. `assistantConversations/{id}` — Isolated AI Teaching Assistant chat history. **Strictly Owner-Only.**
20. `promptTemplates/{moduleType}` — Admin-managed dynamic prompt overrides without code deploy.
21. `adminAuditLogs/{id}` — Immutable backend-written audit trail for every admin action.
22. `errorLogs/{id}` — Centralized backend error logs.

## Composite Indexes & Pagination
All composite indexes are defined in [firestore.indexes.json](../firestore.indexes.json). List queries use `limit(pageSize + 1)` + cursor `startAfter(lastDoc)` to avoid offset scans.
