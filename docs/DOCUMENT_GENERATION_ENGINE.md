# EduDoc AI — Document Generation Engine Architecture

Seluruh 15 generator dokumen berbagi satu **Document Generation Engine** yang modular dan reusable — tidak ada generator yang memiliki pipeline ekspor atau penyimpanan terpisah.

## Pipeline 12 Tahap
```text
User Input (React Form + Zod)
  → Backend Auth & Quota Guard (Firebase ID Token + Rate Limit)
  → Educational Context Builder (Identity + Owner References + Dynamic AI Config & Prompt Templates)
  → Gemini Structured JSON Generation (@google/genai, responseMimeType: application/json)
  → Strict Zod Output Validation (+ 1 low-temp repair retry)
  → NormalizedDocumentModel (packages/shared/src/utils/normalizer.ts)
  → Semantic HTML Renderer (packages/shared/src/utils/htmlRenderer.ts)
  → Atomic Firestore Save (documents + documentVersions v1 + generationHistory + usageStatistics)
  → Editable Smart Document Editor (Tiptap + Auto-Save + Version History)
  → AI Educational Quality Reviewer (9 dimensions + 1-click section fix)
  → Multi-Format Binary Export (DOCX / PDF / XLSX / PPTX / HTML + Magic Byte Validation)
  → Direct Download (Spark) or Firebase Storage (Blaze)
```

## Modul Inti
- **Schemas**: `packages/shared/src/schemas/modules/{planning,materials,assessments,administration}.ts`
- **Normalizer & HTML Renderer**: `packages/shared/src/utils/{normalizer,htmlRenderer}.ts`
- **AI Prompts & Provider**: `functions/src/ai/{provider,geminiProvider,configService,prompts/modulePrompts}.ts`
- **Generation Engine**: `functions/src/engine/generationEngine.ts`
- **Quality Engine**: `functions/src/quality-engine/qualityReviewer.ts`
- **Exporters**: `functions/src/exporters/{docxRenderer,pdfRenderer,xlsxRenderer,pptxRenderer,exportService}.ts`
- **Spark API Transport**: `apps/api/src/server.ts` & `apps/web/src/services/backendClient.ts`
