# EduDoc AI — Library Ecosystem & Dependency Audit

## 1. Library yang Dipilih & Alasan Teknis
| Kategori | Library | Workspace | Alasan Pemilihan |
| :--- | :--- | :--- | :--- |
| **Rich Text Editor** | `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-table`, `@tiptap/extension-link`, `@tiptap/extension-text-align`, `@tiptap/extension-underline`, `@tiptap/extension-highlight`, `@tiptap/extension-placeholder`, `@tiptap/extension-task-list` + Custom `Image` & `PageBreak` nodes | `apps/web` | Standar industri ProseMirror, modular, mendukung tabel/image/page-break/link, zero duplikasi editor. |
| **DOCX Generation** | `docx`, `docxtemplater`, `pizzip` | `functions`, `apps/api` | `docx` menghasilkan A4 OpenXML asli dari data terstruktur; `docxtemplater` + `pizzip` mendukung template DOCX kustom & inspeksi XML test. |
| **PDF Generation** | `pdfmake`, `pdf-parse` | `functions`, `apps/api` | Pure JS/TS tanpa Chromium (ringan untuk Spark API/Functions), mendukung `dontBreakRows`, header/footer & nomor halaman. `pdf-parse` untuk Reference Reader & PDF test inspection. |
| **XLSX & PPTX** | `exceljs`, `pptxgenjs` | `functions`, `apps/api` | Standar TypeScript untuk multi-sheet Excel (dengan formula `SUM`) dan slide PowerPoint 16:9. |
| **Forms & Validation** | `react-hook-form`, `@hookform/resolvers`, `zod`, `date-fns` | `apps/web`, `packages/shared` | Single source of truth validasi client & server via Zod; pemformatan tanggal ringan via `date-fns`. |
| **UI & State** | Tailwind CSS v4, Radix UI primitives, `lucide-react`, `sonner`, `@tanstack/react-query`, `zustand` | `apps/web` | Ringan, aksesibel, zero bloat (tidak memasang library duplikat). |
| **AI & Firebase** | `@google/genai`, `firebase`, `firebase-admin` | `apps/web`, `apps/api`, `functions` | SDK resmi Google Gemini (eksklusif backend) & Firebase Spark Plan compatible. |

## 2. Audit Duplikasi & Kompatibilitas
- Tidak ada library editor ganda, tidak ada library HTTP client ganda (menggunakan `fetch` native), dan tidak ada library PDF berat berbasis Puppeteer yang tidak cocok dengan free tier.
- Seluruh workspace menggunakan TypeScript `5.8.2` (`strict: true`), Vite `6.2+`, React `19`, dan Vitest `3.x`.
