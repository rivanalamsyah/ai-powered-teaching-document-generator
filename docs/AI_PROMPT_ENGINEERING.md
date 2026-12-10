# EduDoc AI — AI Prompt Engineering & Quality Reviewer

## 1. Prompt Spesifik per Modul (15 Generator)
Setiap modul memiliki `role`, `pedagogicalGuidelines`, dan kontrak `jsonSchemaDescription` tersendiri di `functions/src/ai/prompts/modulePrompts.ts`, serta dapat di-override dinamis oleh Admin melalui Firestore `promptTemplates/{moduleType}` tanpa mengubah source code.

Setiap prompt menyertakan konteks: jenjang pendidikan, kurikulum, mata pelajaran, kelas/fase, semester, topik, CP/TP, alokasi waktu, karakteristik peserta didik, model/metode, tingkat kesulitan, bahasa, dan kutipan dokumen referensi pengguna (jika dilampirkan).

## 2. Mekanisme Dual-Stage: AI Generator + AI Quality Reviewer
- **AI Generator** menghasilkan draft terstruktur yang divalidasi ketat dengan Zod.
- **AI Quality Reviewer** (`functions/src/quality-engine/qualityReviewer.ts`) mengaudit dokumen pada **9 dimensi mutu** (0–100):
  1. Kelengkapan konten (`completeness`)
  2. Konsistensi antarbagian (`consistency`)
  3. Relevansi aktivitas dengan tujuan (`alignmentWithObjectives`)
  4. Kesesuaian asesmen (`assessmentValidity`)
  5. Tingkat kognitif (`cognitiveDepth`)
  6. Akurasi & logika (`logicalAccuracy`)
  7. Kualitas pertanyaan (`questionQuality`)
  8. Ketepatan kunci jawaban (`answerKeyAccuracy`)
  9. Konsistensi alokasi waktu (`timeAllocationConsistency`)
- Hasil review disimpan di Firestore (`documents/{id}.qualityReview`), menandai klaim yang belum terverifikasi (`unverifiedClaims`), dan menyediakan tombol **Perbaiki Bagian Ini dengan AI** langsung di editor.

## 3. Anti-Halusinasi & Kejujuran Akademik
- AI dilarang mengarang nomor peraturan resmi, kode kurikulum, atau referensi palsu.
- `AI Teaching Assistant` diwajibkan menyatakan keterbatasan jika informasi tidak memadai.
