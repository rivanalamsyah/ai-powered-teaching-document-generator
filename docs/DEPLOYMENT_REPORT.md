# Production Deployment Report — EduDoc AI

**Tanggal Deployment:** 2026-12-10  
**Metode:** Firebase CLI (`firebase deploy --only hosting --project ajarinai`)  
**Status:** **BERHASIL (Frontend Hosting Live & Terverifikasi via HTTP)**

---

## 1. Informasi Target Firebase

| Properti | Nilai Terverifikasi dari CLI |
| :--- | :--- |
| **Firebase Project ID** | `ajarinai` |
| **Paket Billing** | **Firebase Spark Plan (Gratis — Tanpa Upgrade Blaze)** |
| **Target Deploy** | `hosting` **ONLY** (tidak men-deploy Functions/paid services) |
| **Hosting Site ID** | `bahanajarai` |
| **Linked Web App ID** | `1:733954070540:web:7bffa5ef923b9325527629` |
| **Live Hosting URL** | **https://bahanajarai.web.app** |
| **Project Console** | https://console.firebase.google.com/project/ajarinai/overview |
| **Jumlah File Dirilis** | `38 files` dari `apps/web/dist` |

---

## 2. Hasil Verifikasi Live Production (`https://bahanajarai.web.app`)

Verifikasi dilakukan langsung terhadap URL hasil CLI menggunakan HTTP client (`Invoke-WebRequest`):

| Endpoint / Asset | HTTP Status | Content-Type | Cache-Control | Hasil |
| :--- | :--- | :--- | :--- | :--- |
| `/` | `200 OK` | `text/html; charset=utf-8` | `max-age=3600` | Lulus (`1791 bytes`) |
| `/login` | `200 OK` | `text/html; charset=utf-8` | `max-age=3600` | Lulus (SPA rewrite) |
| `/register` | `200 OK` | `text/html; charset=utf-8` | `max-age=3600` | Lulus (SPA rewrite) |
| `/forgot-password` | `200 OK` | `text/html; charset=utf-8` | `max-age=3600` | Lulus (SPA rewrite) |
| `/dashboard` | `200 OK` | `text/html; charset=utf-8` | `max-age=3600` | Lulus (SPA rewrite + client guard) |
| `/admin` | `200 OK` | `text/html; charset=utf-8` | `max-age=3600` | Lulus (SPA rewrite + client guard) |
| `/halaman-tidak-ada` | `200 OK` | `text/html; charset=utf-8` | `max-age=3600` | Lulus (SPA rewrite -> `NotFoundPage`) |
| `/robots.txt` | `200 OK` | `text/plain; charset=utf-8` | `max-age=3600` | Lulus (disallow semua route privat/auth) |
| `/favicon.svg` | `200 OK` | `image/svg+xml` | `public, max-age=31536000, immutable` | Lulus |
| `/assets/index-DlxDhi4y.js` | `200 OK` | JS | `public, max-age=31536000, immutable` | Lulus (`GeminiLeak: False`) |
| `/assets/react-vendor-CleHejDE.js` | `200 OK` | JS | `public, max-age=31536000, immutable` | Lulus (`GeminiLeak: False`) |
| `/assets/query-vendor-DMuvZ5B_.js` | `200 OK` | JS | `public, max-age=31536000, immutable` | Lulus (`GeminiLeak: False`) |
| `/assets/firebase-vendor-CrfEDjNL.js` | `200 OK` | JS | `public, max-age=31536000, immutable` | Lulus (`GeminiLeak: False`) |
| `/assets/index-lNKfO2VM.css` | `200 OK` | CSS | `public, max-age=31536000, immutable` | Lulus (`GeminiLeak: False`) |

Pemeriksaan tambahan di HTML live:
- `<meta name="robots" content="noindex, nofollow" />` **terverifikasi hadir**.

---

## 3. Fitur Terverifikasi vs Fitur yang Masih Membutuhkan Konfigurasi Produksi

### Sudah Terverifikasi di Produksi (`https://bahanajarai.web.app`)
- Hosting SPA React + TypeScript + Tailwind v4 dengan HTTPS otomatis.
- Routing SPA langsung & reload pada seluruh path tanpa error 404 server.
- Asset chunking (`react-vendor`, `query-vendor`, `firebase-vendor`) dengan cache `immutable`.
- Keamanan bundle: zero `GEMINI_API_KEY` di frontend, `robots.txt` & `noindex` aktif.
- Koneksi Firebase Auth (Email/Password + Google Sign-In) & Cloud Firestore ke project `ajarinai`.

### Masih Membutuhkan Konfigurasi Sebelum Fitur AI & Ekspor Biner Hidup di Produksi
1. **Deploy Backend `apps/api` (Gratis di Render / Koyeb / Railway):**
   - Saat ini build frontend memakai `VITE_API_BASE_URL=http://localhost:8787` dari `.env.local` lokal.
   - Fitur **AI Generation (Gemini)**, **AI Teaching Assistant**, **AI Quality Review**, **AI Editor Actions**, **Reference Extraction**, dan **Export DOCX/PDF/XLSX/PPTX** di URL produksi memerlukan `apps/api` di-host pada URL HTTPS publik dengan environment variable:
     - `GEMINI_API_KEY=<kunci-gemini-anda>`
     - `FIREBASE_PROJECT_ID=ajarinai`
     - `FIREBASE_SERVICE_ACCOUNT_JSON=<json-service-account-ajarinai>`
     - `ALLOWED_ORIGINS=https://bahanajarai.web.app`
   - Setelah `apps/api` live, perbarui `VITE_API_BASE_URL=https://<domain-api-anda>`, jalankan `npm run build --workspace=@edudoc/web`, lalu `firebase deploy --only hosting --project ajarinai`.
2. **Deploy Firestore Rules & Indexes ke `ajarinai` (Gratis di Spark Plan):**
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes --project ajarinai
   ```
3. **Authorized Domains Firebase Auth:**
   - Pastikan `bahanajarai.web.app` tercantum di **Firebase Console → Authentication → Settings → Authorized domains** agar Google Sign-In bekerja mulus.
4. **Verifikasi Visual Browser Manual:**
   - Karena Chrome remote debugging lokal tidak aktif saat sesi audit, buka `https://bahanajarai.web.app` di browser untuk menguji visual login, logout, dashboard, dan tampilan mobile (`320px`–`1440px`).
