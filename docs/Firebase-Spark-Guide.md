# EduDoc AI — Firebase Spark Plan (Free Tier) Compatibility & Setup Guide

Dokumen ini memastikan **EduDoc AI** berjalan 100% penuh pada **Firebase Spark Plan (Gratis)** tanpa mewajibkan upgrade ke Blaze Plan dan tanpa mengekspos `GEMINI_API_KEY` di frontend.

---

## 1. Matriks Kompatibilitas Layanan Firebase Spark Plan

| Layanan | Status di Spark Plan | Implementasi di EduDoc AI |
| :--- | :--- | :--- |
| **Firebase Authentication** | **GRATIS** (Email/Password, Google Sign-In, Verification, Reset) | Digunakan langsung untuk seluruh 13 fitur auth & RBAC. |
| **Cloud Firestore** | **GRATIS** (1 GiB storage, 50K reads/hari, 20K writes/hari) | Database utama 22 collection dengan agregasi `usageStatistics` agar hemat reads. |
| **Firebase Hosting** | **GRATIS** (10 GB storage, 360 MB/hari transfer, SSL & SPA fallback) | Hosting frontend React + Vite (`npm run deploy:spark`). |
| **Firebase Analytics** | **GRATIS** | Terpasang aman di `apps/web/src/config/firebase.ts`. |
| **Firebase Cloud Functions** | **Membutuhkan Blaze Plan** | **Tidak wajib!** Digantikan oleh backend gratis `apps/api` (Node.js HTTP Server) yang bisa di-host gratis di **Render Free Tier / Koyeb / Fly.io** atau dijalankan lokal via `npm run dev:api`. |
| **Firebase Cloud Storage** | **Membutuhkan Blaze Plan** (untuk bucket baru) | **Tidak wajib!** Ekspor DOCX/PDF/XLSX/PPTX di-stream langsung sebagai binary download dari `apps/api`; ekstraksi referensi PDF/DOCX/XLSX/TXT disimpan di Firestore; foto profil dikompresi 256×256 JPEG jika `VITE_ENABLE_FIREBASE_STORAGE=false`. |

---

## 2. Keamanan Gemini API Key pada Spark Plan
- **TIDAK PERNAH** menaruh `GEMINI_API_KEY` di `apps/web/.env.local`, `VITE_*`, atau GitHub.
- `GEMINI_API_KEY` hanya disimpan di backend `apps/api/.env` (lokal) atau Environment Variables pada hosting gratis backend Anda (Render / Koyeb / Railway).
- Setiap permintaan dari React (`apps/web/src/services/backendClient.ts`) mengirim `Authorization: Bearer <Firebase ID Token>` yang diverifikasi oleh `firebase-admin` di `apps/api/src/server.ts`.

---

## 3. Cara Menjalankan Lokal (100% Gratis di Spark Plan)

### A. Frontend (`apps/web/.env.local`)
Sudah dikonfigurasi untuk project `ajarinai`:
```env
VITE_BACKEND_MODE=http
VITE_API_BASE_URL=http://localhost:8787
VITE_ENABLE_FIREBASE_STORAGE=false
```

### B. Backend Spark API (`apps/api/.env`)
Buat file `apps/api/.env` (otomatis diabaikan oleh `.gitignore`):
```env
PORT=8787
CORS_ORIGIN=http://localhost:5173,https://ajarinai.web.app,https://ajarinai.firebaseapp.com
GEMINI_API_KEY=isi_gemini_api_key_anda_disini
FIREBASE_PROJECT_ID=ajarinai
# Unduh Service Account JSON gratis dari Firebase Console -> Project Settings -> Service Accounts
FIREBASE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}
```

### C. Jalankan Kedua Server
```powershell
# Terminal 1 — Backend API (Gemini + DOCX/PDF/XLSX/PPTX + Reference Extractor)
npm run build:shared
npm run build:functions
npm run dev:api

# Terminal 2 — Frontend React + Vite
npm run dev
```

---

## 4. Deployment Production 100% Gratis (Zero Billing)

### Step 1: Deploy Firebase Hosting + Firestore Rules & Indexes (Spark Plan)
`firebase.json` **tidak** menyertakan `functions` atau `storage`, sehingga perintah berikut dijamin tidak meminta upgrade Blaze:
```powershell
npm run deploy:spark
```
*(Menjalankan `npm run build:shared && npm run build:web && firebase deploy --only hosting,firestore`)*

### Step 2: Deploy Backend Gratis (`apps/api`)
Deploy folder repository ini ke **Render (Free Web Service)** atau **Koyeb (Free Tier)**:
- **Build Command:** `npm install && npm run build:shared && npm run build:functions && npm run build:api`
- **Start Command:** `npm run start --workspace=apps/api`
- **Environment Variables:** `GEMINI_API_KEY`, `FIREBASE_PROJECT_ID=ajarinai`, `FIREBASE_SERVICE_ACCOUNT_JSON`, `CORS_ORIGIN=https://ajarinai.web.app,https://ajarinai.firebaseapp.com`.
- Setelah mendapatkan URL HTTPS (misal `https://edudoc-api.onrender.com`), ubah `VITE_API_BASE_URL` di `apps/web/.env.local` lalu jalankan `npm run deploy:spark`.

---

## 5. Cara Migrasi ke Blaze Plan di Masa Depan (Opsional)
Tidak ada kode UI atau business logic yang perlu ditulis ulang berkat abstraksi `backendClient.ts`:
1. Ubah `VITE_BACKEND_MODE=firebase-functions` dan `VITE_ENABLE_FIREBASE_STORAGE=true` di `apps/web/.env.local`.
2. Tambahkan blok `"functions"` dan `"storage"` kembali ke `firebase.json`.
3. Setel secret: `firebase functions:secrets:set GEMINI_API_KEY`.
4. Jalankan `firebase deploy`.
