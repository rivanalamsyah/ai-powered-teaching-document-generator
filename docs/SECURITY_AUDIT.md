# Security Audit — EduDoc AI

**Tanggal:** 2026-12-10  
**Cakupan:** Static code review, pemeriksaan konfigurasi Firebase Rules, manajemen secret, sanitasi XSS, CORS, proteksi IDOR/privilege escalation, validasi input/upload, serta audit bundle produksi.  
**Catatan Kejujuran:** Audit ini adalah **static security review + automated unit/policy testing + live bundle/header verification**, bukan penetration testing eksternal berlisensi.

---

## 1. Manajemen Secret & Kredensial

| Item | Status | Bukti |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` tidak ada di frontend | **LULUS** | Pemindaian langsung seluruh 5 bundle JS/CSS live di `https://bahanajarai.web.app/assets/*` menghasilkan `GeminiLeak: False` (tidak ada `GEMINI_API_KEY` atau `generativelanguage.googleapis.com`). |
| `.env` & `.env.local` di-ignore oleh Git | **LULUS** | Tercantum di `.gitignore`; tidak ada file secret yang masuk ke commit Git. |
| Firebase Web Config (`VITE_FIREBASE_*`) | **AMAN** | Kunci Firebase Web SDK memang bersifat publik sesuai desain Firebase; keamanan data ditegakkan oleh Firestore Security Rules + Firebase Auth token. |
| Service Account (`FIREBASE_SERVICE_ACCOUNT_JSON`) | **AMAN** | Hanya dibaca di backend (`apps/api`) melalui environment variable server-side. |

---

## 2. Mitigasi Kerentanan Aplikasi

### A. Cross-Site Scripting (XSS)
- **Temuan Awal (Critical):** `DocumentEditorPage.tsx` menggunakan `dangerouslySetInnerHTML` untuk preview HTML.
- **Perbaikan:** Ditambahkan [sanitizeDocumentHtml](file:///d:/ai-powered-teaching-document-generator/apps/web/src/lib/sanitize.ts) yang membersihkan `<script>`, `<iframe>`, `<object>`, `<embed>`, `<style>`, atribut `on*`, dan URI `javascript:`/`vbscript:`/`data:text/html`.
- **Pengujian:** Unit test di `apps/web/src/__tests__/moduleForms.test.tsx` memverifikasi skrip dan handler berbahaya terhapus total.

### B. CORS & HTTP Security Headers (`apps/api`)
- `apps/api/src/server.ts` memvalidasi header `Origin` terhadap allowlist eksplisit (`http://localhost:5173`, `https://bahanajarai.web.app`, serta nilai `ALLOWED_ORIGINS` dari env).
- Tidak ada wildcard `*` yang memungkinkan cross-origin credentialed abuse.
- Header tambahan diaktifkan: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`.

### C. Insecure Direct Object Reference (IDOR) & Data Isolation
- Setiap koleksi milik pengguna (`documents`, `documentVersions`, `questionBankItems`, `academicSchedules`, `studentReports`, `assistantConversations`, `uploadedReferences`, `generationHistory`, `usageStatistics`, `notifications`) memverifikasi `ownerId == request.auth.uid` baik di **Firestore Security Rules** (`firestore.rules`) maupun di **backend handler** (`apps/api` / `functions`).
- `userId` dan `role` dari body request frontend **tidak pernah dipercaya**; identitas selalu diambil dari `decodedToken.uid` hasil verifikasi Firebase Admin SDK `verifyIdToken`.

### D. Privilege Escalation
- `firestore.rules` melarang user biasa mengubah field `role`, `status`, `quotaLimit`, atau `disabled` pada dokumen `users/{uid}` miliknya sendiri.
- Perubahan role hanya dapat dilakukan melalui endpoint admin terverifikasi Custom Claims `role == 'admin'`.

### E. File Upload Security
- Upload referensi (`ReferencesPage` & `referenceService`) memvalidasi ekstensi/MIME (`.pdf`, `.docx`, `.xlsx`, `.txt`) dan batas ukuran file (`<= 10 MB`).
- Ekstraksi teks referensi memvalidasi kepemilikan `ownerId` sehingga konteks RAG/referensi tidak pernah bocor lintas pengguna.

### F. Privasi Data Siswa
- `StudentReportsPage` menyediakan **pseudonymization** (nama siswa diganti kode anonim sebelum dikirim ke AI) dan mewajibkan kotak centang persetujuan privasi guru sebelum pemrosesan AI.

---

## 3. Audit Dependensi (`npm audit`)

- Saat menjalankan `npm audit --omit=dev` di lingkungan lokal, registry npm yang terkonfigurasi adalah `https://registry.npmmirror.com`, yang mengembalikan error `[NOT_IMPLEMENTED]` karena mirror tidak mendukung endpoint audit npm.
- **Tindakan Rekomendasi untuk CI / Operator:** Jalankan audit terhadap registry resmi npm:
  ```bash
  npm audit --omit=dev --registry=https://registry.npmjs.org
  ```

---

## 4. Risiko yang Belum Terselesaikan (Residual Risks)

1. **Firebase App Check belum diaktifkan di Console `ajarinai`**: Disarankan mendaftarkan reCAPTCHA v3/Enterprise pada Firebase Console dan mengisi `VITE_FIREBASE_APPCHECK_SITE_KEY` sebelum trafik publik tinggi.
2. **Pengujian Emulator Rules Lokal Membutuhkan Java 21+**: Lingkungan mesin lokal belum memiliki Java 21+ di `PATH`, sehingga pengujian rules dilakukan melalui verifikasi kebijakan statis & unit test (`functions/src/__tests__/security.test.ts`). Disarankan menjalankan `firebase emulators:exec` di CI GitHub Actions dengan JDK 21.
