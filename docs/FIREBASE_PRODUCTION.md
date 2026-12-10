# Firebase Production & Spark Plan Compatibility — EduDoc AI

**Tanggal:** 2026-12-10  
**Firebase Project ID:** `ajarinai`  
**Firebase Hosting Site:** `bahanajarai` (`https://bahanajarai.web.app`)  
**Linked Web App ID:** `1:733954070540:web:7bffa5ef923b9325527629`  
**Paket Firebase:** **Spark Plan (Free Tier — Rp 0 / \$0)**

---

## 1. Matriks Kompatibilitas Firebase Spark Plan

| Layanan | Status pada Spark Plan | Implementasi di EduDoc AI |
| :--- | :--- | :--- |
| **Firebase Authentication** | Gratis (Email/Password & Google Sign-In) | Aktif penuh untuk 13 alur autentikasi & RBAC. |
| **Cloud Firestore** | Gratis (50K reads / 20K writes / 1 GiB per hari) | Aktif penuh untuk 22 koleksi dengan autosave ter-debounce & query terindeks. |
| **Firebase Hosting** | Gratis (10 GB storage, 360 MB/hari transfer) | **Aktif & sudah di-deploy** ke `https://bahanajarai.web.app`. |
| **Firebase Storage** | Dibatasi/membutuhkan Blaze pada project baru | Dinonaktifkan secara default (`VITE_ENABLE_FIREBASE_STORAGE=false`); ekspor dokumen & ekstraksi referensi berjalan langsung via `apps/api` tanpa bucket Storage berbayar. |
| **Cloud Functions (Gen 2)** | Membutuhkan Blaze Plan | **TIDAK di-deploy** ke Firebase. Digantikan oleh `apps/api` (Node.js HTTP server gratis di Render/Koyeb/Railway) yang menggunakan ulang engine yang sama. |

---

## 2. Audit File Konfigurasi Firebase

| File | Status | Keterangan |
| :--- | :--- | :--- |
| [firebase.json](file:///d:/ai-powered-teaching-document-generator/firebase.json) | Terverifikasi | Hosting menargetkan `"site": "bahanajarai"`, `"public": "apps/web/dist"`, SPA rewrite `** -> /index.html`, cache `immutable` 1 tahun untuk `/assets/**` & `favicon.svg`. |
| [.firebaserc](file:///d:/ai-powered-teaching-document-generator/.firebaserc) | Terverifikasi | Default project `ajarinai`. |
| [firestore.rules](file:///d:/ai-powered-teaching-document-generator/firestore.rules) | Terverifikasi | Tidak ada `allow read, write: if true`; validasi `ownerId`, tipe data, dan proteksi role. |
| [firestore.indexes.json](file:///d:/ai-powered-teaching-document-generator/firestore.indexes.json) | Terverifikasi | Composite indexes tersedia untuk query dokumen, riwayat, bank soal, jadwal, dan log. |
| [storage.rules](file:///d:/ai-powered-teaching-document-generator/storage.rules) | Siap (opsional) | Validasi ukuran, MIME, dan ownership siap pakai apabila Storage diaktifkan di masa depan. |

---

## 3. Optimasi Kuota Firestore (Spark Plan)

1. **Autosave Debounce:** `DocumentEditorPage` men-debounce autosave (2.5 detik) untuk mencegah write berlebihan saat mengetik.
2. **TanStack Query Caching:** `staleTime` mencegah pembacaan ulang Firestore yang tidak perlu saat berpindah tab/halaman.
3. **Pagination & Query Limits:** Daftar dokumen, riwayat AI, bank soal, dan log admin menggunakan `limit()` serta filter terindeks.
4. **Pemisahan Konten Besar:** Riwayat versi disimpan pada sub-koleksi / koleksi `documentVersions` terpisah, bukan menumpuk di satu dokumen besar.

---

## 4. Langkah Deploy Rules & Indexes (Gratis di Spark Plan)

Aturan keamanan dan index Firestore dapat di-deploy kapan saja tanpa biaya:
```bash
firebase deploy --only firestore:rules,firestore:indexes --project ajarinai
```
*(Jangan menjalankan `firebase deploy` tanpa `--only` agar tidak mencoba men-deploy Cloud Functions yang memicu permintaan upgrade Blaze Plan.)*
