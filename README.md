# EduDoc AI — AI-Powered Teaching Document Generator

**EduDoc AI** adalah platform berbasis Artificial Intelligence (Google Gemini AI + Firebase) yang membantu guru SD/SMP/SMA/SMK, dosen, dan instruktur menyusun, menyunting, mengelola, dan mengekspor dokumen pembelajaran secara otomatis ke format **DOCX, PDF, XLSX, PPTX, dan HTML**.

---

## Arsitektur Monorepo

```text
├── packages/shared   # TypeScript types, 20-module registry, 15-module Zod schemas, normalizer & HTML renderer
├── apps/web          # React 19 + TypeScript (strict) + Vite + Tailwind CSS v4 + shadcn/ui + Tiptap + TanStack Query + Zustand
├── functions         # Firebase Cloud Functions v2 (TypeScript) + @google/genai + DOCX/PDF/XLSX/PPTX Exporters + Reference Reader
├── firebase.json     # Hosting, Functions, Firestore, Storage, Emulator Suite config
├── firestore.rules   # Strict ownership & RBAC Firestore Security Rules
├── storage.rules     # Validated file upload & private export Storage Rules
└── firestore.indexes.json
```

---

## 20 Modul Produk

1. **AI Lesson Planner** (`lesson-planner`)
2. **AI Modul Ajar Generator** (`modul-ajar`)
3. **AI RPP Generator** (`rpp`)
4. **AI LKPD Generator** (`lkpd`)
5. **AI Teaching Materials Generator** (`teaching-materials`)
6. **AI Assessment Generator** (`assessment`)
7. **AI Question Bank Generator** (`question-bank`)
8. **AI Quiz Generator** (`quiz`)
9. **AI HOTS Question Generator** (`hots-questions`)
10. **AI Rubric Generator** (`rubric`)
11. **AI Academic Planner** (`academic-planner`)
12. **AI Prota & Promes Generator** (`prota-promes`)
13. **AI Teaching Journal** (`teaching-journal`)
14. **AI Student Report Generator** (`student-report`)
15. **AI Remedial & Enrichment Planner** (`remedial-enrichment`)
16. **AI Teaching Assistant** (`/assistant`)
17. **Smart Document Editor** (Tiptap + AI Inline Refine + Version History) (`/documents/:id`)
18. **Document Template Library** (`/templates`)
19. **Document Management** (`/documents`)
20. **AI Reference Document Reader** (PDF/DOCX/TXT extraction & AI grounding) (`/references`)

---

## Panduan Setup & Menjalankan Lokal

### 1. Instalasi Dependensi
```bash
npm install
npm run build
```

### 2. Konfigurasi Environment Frontend
Salin `.env.example` menjadi `apps/web/.env.local` dan isi kredensial Firebase Web App Anda:
```bash
cp .env.example apps/web/.env.local
```

### 3. Konfigurasi Gemini API Key (Backend Only — Secret Manager)
API Key Gemini **tidak pernah** disimpan atau diakses di frontend. Setel melalui Firebase Functions Secrets:
```bash
firebase functions:secrets:set GEMINI_API_KEY
```
Untuk pengujian lokal dengan Firebase Emulator Suite, buat file `functions/.secret.local`:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### 4. Seed Data Dinamis Firestore
Isi collection awal (`educationLevels`, `subjects`, `curriculumReferences`, `documentTemplates`, `systemSettings`, `aiConfigurations`):
```bash
npm run seed
```

### 5. Menjalankan Development & Pengujian
```bash
# Jalankan frontend Vite
npm run dev

# Jalankan seluruh unit & integration tests
npm test

# Jalankan Firebase Emulator Suite (membutuhkan Java 21+)
npm run emulators
```

### 6. Deployment ke Firebase Production
```bash
npm run build
firebase deploy
```

---

## Dokumentasi Teknis Lengkap
- [Firebase-Spark-Guide.md](docs/Firebase-Spark-Guide.md) — **Panduan Kompatibilitas Firebase Spark Plan (100% Gratis, Zero Billing)**
- [Architecture.md](docs/Architecture.md) — Arsitektur monorepo & alur data
- [Database.md](docs/Database.md) — Skema 22 collection Firestore & indexing
- [API.md](docs/API.md) — Referensi Cloud Functions v2 (User & Admin)
- [AI-Integration.md](docs/AI-Integration.md) — Integrasi Gemini AI, prompt dinamis & optimasi biaya
- [Security.md](docs/Security.md) — RBAC, Custom Claims, Privasi Dokumen & Pseudonymisasi Siswa
- [Deployment.md](docs/Deployment.md) — Environment setup, deploy `ajarinai`, & strategi Backup/Recovery
- [Audit-Report.md](docs/Audit-Report.md) — Laporan Audit Engineering Komprehensif (25 poin)

