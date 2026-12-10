# EduDoc AI — Export Verification & Testing Guide

## 1. Cakupan Pengujian Otomatis (`npm test`)
1. **Shared Registry & Zod Schemas** (`packages/shared/src/__tests__/modules.test.ts`): verifikasi 20 modul unik, 15 pasangan skema input/output, normalizer, dan semantic HTML renderer.
2. **Frontend 15 Module Forms** (`apps/web/src/__tests__/moduleForms.test.tsx`): memastikan ke-15 generator merender kontrol pedagogis masing-masing tanpa error.
3. **Security Policy & Dynamic Prompts** (`functions/src/__tests__/security.test.ts`): verifikasi `firestore.rules` menolak bypass admin pada dokumen pribadi, melarang self-escalation role/plan, mendukung Custom Claims, dan menerapkan override prompt dinamis.
4. **Binary Magic Bytes & Prompt Contracts** (`functions/src/__tests__/exporters.test.ts`): verifikasi 15 prompt builder + header biner asli (`PK`, `%PDF`).
5. **Deep Export Structure Inspection** (`functions/src/__tests__/exportInspection.test.ts`):
   - **DOCX**: Membuka arsip ZIP dengan `PizZip` dan memverifikasi `word/document.xml` memuat `w:w="11906"` & `w:h="16838"` (A4), `w:keepNext`, `w:cantSplit`, identitas sekolah, dan teks Bahasa Indonesia.
   - **PDF**: Mem-parse buffer PDF asli dengan `pdf-parse` untuk memastikan multi-halaman (cover + isi) dan teks Bahasa Indonesia terbaca utuh.
   - **XLSX**: Memuat ulang workbook dengan `ExcelJS` dan memverifikasi jumlah sheet, baris `TOTAL`, dan formula `SUM(B2:B4)`.
   - **PPTX**: Membuka arsip ZIP dengan `PizZip` dan memverifikasi XML `ppt/slides/slide1.xml` & `slide3.xml`.

## 2. Menjalankan Pengujian
```powershell
npm run build
npm run typecheck
npm test
```
