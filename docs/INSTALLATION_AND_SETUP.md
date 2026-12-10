# EduDoc AI — Installation & Setup Guide

## 1. Prasyarat
- Node.js `v20+` (teruji di Node `v24.15.0`, npm `11.12.1`)
- Firebase CLI (`npm i -g firebase-tools`)
- Akun Firebase **Spark Plan (Gratis)** — project `ajarinai`
- Google Gemini API Key (dari Google AI Studio — **hanya disimpan di backend**)

## 2. Instalasi
```powershell
git clone https://github.com/rivanalamsyah/ai-powered-teaching-document-generator.git
cd ai-powered-teaching-document-generator
npm install
npm run build
```

## 3. Konfigurasi Environment
1. **Frontend (`apps/web/.env.local`)** — salin dari `.env.example` (sudah terkonfigurasi untuk `ajarinai` dengan `VITE_BACKEND_MODE=http`).
2. **Backend Spark API (`apps/api/.env`)** — buat file lokal (tidak di-commit ke Git):
   ```env
   PORT=8787
   CORS_ORIGIN=http://localhost:5173,https://ajarinai.web.app,https://ajarinai.firebaseapp.com
   GEMINI_API_KEY=your_gemini_api_key_here
   FIREBASE_PROJECT_ID=ajarinai
   FIREBASE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}
   ```

## 4. Menjalankan Pengembangan Lokal
```powershell
# Terminal 1: Backend API (Gemini + Exporters + Quality Reviewer)
npm run dev:api

# Terminal 2: Frontend React + Vite
npm run dev
```

## 5. Pengujian & Deployment Spark Plan
```powershell
# Typecheck + Unit/Export/Security Tests
npm run typecheck
npm test

# Deploy Hosting + Firestore Rules & Indexes (100% Gratis — Spark Plan)
npm run deploy:spark
```
