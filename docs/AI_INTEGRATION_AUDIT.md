# AI Integration Audit — EduDoc AI

**Tanggal:** 2026-12-10  
**SDK:** `@google/genai` (Official Google Gen AI SDK)  
**Model Default:** `gemini-2.5-flash` (dapat dikonfigurasi dinamis lewat `aiConfigurations` di Firestore & env)

---

## 1. Arsitektur Keamanan API Key

- **Frontend (`apps/web`) tidak memiliki akses ke `GEMINI_API_KEY`.**
- Seluruh pemanggilan Gemini AI diarahkan melalui `apps/api` (mode Spark `VITE_BACKEND_MODE=http`) atau `functions` (mode Blaze opsional).
- Pemindaian bundle produksi live (`https://bahanajarai.web.app/assets/*.js`) mengonfirmasi **0 kebocoran** `GEMINI_API_KEY` maupun endpoint `generativelanguage.googleapis.com`.

---

## 2. Pipeline Generasi & Validasi (11 Tahap)

1. Validasi sesi Firebase ID Token di backend (`verifyIdToken`).
2. Pemeriksaan kuota & rate limit per pengguna (`usageStatistics` & batas harian).
3. Validasi payload input generator menggunakan schema **Zod** per modul (`packages/shared/src/schemas/moduleSchemas.ts`).
4. Penyusunan konteks pendidikan spesifik (jenjang, kurikulum, fase/kelas, semester, mata pelajaran, alokasi waktu, karakteristik siswa) + referensi unggahan milik user (`ownerId` terverifikasi).
5. Pemilihan prompt khusus per jenis dokumen (`functions/src/ai/prompts/modulePrompts.ts` — 15 prompt berbeda, bukan 1 prompt generik).
6. Pemanggilan **Gemini Structured Output** (`responseMimeType: "application/json"`) dengan retry mechanism & timeout.
7. Parsing & validasi hasil JSON dengan **Zod** (`outputSchema.safeParse`).
8. **AI Quality Reviewer** (`functions/src/ai/reviewer/qualityReviewer.ts`) menilai 9 dimensi pedagogis (kelengkapan, konsistensi antarbagian, relevansi aktivitas, asesmen, level kognitif, logika, kualitas soal, akurasi kunci jawaban, alokasi waktu) serta menandai informasi yang memerlukan verifikasi guru.
9. Normalisasi ke `NormalizedDocumentModel` (`packages/shared/src/engine/documentNormalizer.ts`) dan render ke HTML terstruktur (`renderNormalizedModelToHtml`).
10. Penyimpanan draft ke Firestore (`documents`, `documentVersions`, `generationHistory`, `usageStatistics`).
11. Dokumen dapat diedit di Tiptap, di-regenerate per bagian, dan diekspor berulang kali ke DOCX/PDF/XLSX/PPTX **tanpa memanggil Gemini ulang**.

---

## 3. Anti-Halusinasi & Etika Akademik

- Setiap system prompt melarang AI mengarang nomor regulasi, kode kurikulum resmi, atau referensi akademik fiktif.
- Informasi yang tidak memiliki sumber terverifikasi ditandai agar diperiksa guru sebelum dipakai.
- Modul **AI Student Report Generator** menerapkan pseudonymization nama siswa dan mewajibkan persetujuan privasi guru sebelum mengirim konteks ke Gemini.

---

## 4. Status Operasional Produksi (Jujur)

- **Kode & Unit Test:** Seluruh schema Zod, normalisasi, prompt builder, dan provider abstraction telah teruji & lulus build/test.
- **Live Gemini di `https://bahanajarai.web.app`:** **Belum aktif di produksi** sampai backend `apps/api` di-deploy ke server HTTPS (mis. Render/Koyeb free tier) dengan `GEMINI_API_KEY` dan `FIREBASE_SERVICE_ACCOUNT_JSON`, lalu `apps/web` di-rebuild & re-deploy dengan `VITE_API_BASE_URL=https://<domain-api-anda>`.
