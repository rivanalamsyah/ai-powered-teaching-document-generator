# RBAC & Authorization Audit — EduDoc AI

**Tanggal:** 2026-12-10  
**Status:** Terverifikasi di Frontend Route Guards, Backend Token Verification, dan Firestore Security Rules.

---

## 1. Definisi Role & Prinsip Least Privilege

| Role | Deskripsi | Default saat Register | Akses Dokumen Pribadi User Lain | Akses `/admin` |
| :--- | :--- | :--- | :--- | :--- |
| `user` | Guru, dosen, instruktur, tutor | **Ya** (otomatis) | **Ditolak** | **Ditolak** |
| `admin` | Administrator platform | Tidak (hanya via Admin SDK Custom Claims) | **Ditolak secara default** (privacy-first) | **Diizinkan** |

---

## 2. Lapisan Penegakan RBAC (Defense in Depth)

### Lapisan 1 — Frontend Route Guards (`apps/web/src/components/auth/RouteGuards.tsx`)
- `PublicOnlyRoute`: Mengarahkan user yang sudah login dari `/login`, `/register`, `/forgot-password` ke `/dashboard`.
- `ProtectedRoute`: Memblokir akses tanpa sesi Firebase Auth aktif dan mengalihkan ke `/login` dengan menyimpan `state.from`.
- `AdminRoute`: Memeriksa `profile?.role === 'admin'` dan mengalihkan user non-admin ke `/dashboard`.
- Sidebar (`AppShell.tsx`): Menu **Admin Panel** hanya dirender apabila role pengguna adalah `admin`.

### Lapisan 2 — Backend Verification (`apps/api` & `functions`)
- Semua endpoint terproteksi mewajibkan header `Authorization: Bearer <Firebase ID Token>`.
- Backend memverifikasi token menggunakan `admin.auth().verifyIdToken(token)`.
- Endpoint administratif (`/api/admin/*`) memeriksa `decodedToken.role === 'admin'` (Custom Claim) dan fallback verifikasi dokumen `users/{uid}` di Firestore, serta mencatat setiap aksi sensitif ke koleksi `adminAuditLogs`.
- Pengguna **tidak dapat** menaikkan role sendiri lewat request payload karena field `role` selalu diabaikan pada endpoint profil pengguna.

### Lapisan 3 — Firestore Security Rules (`firestore.rules`)
- Fungsi helper:
  - `isSignedIn()`: `request.auth != null`
  - `isOwner(uid)`: `isSignedIn() && request.auth.uid == uid`
  - `isAdmin()`: `isSignedIn() && request.auth.token.role == 'admin'`
- **Proteksi Dokumen Pribadi:** Koleksi `documents`, `documentVersions`, `questionBankItems`, `academicSchedules`, `studentReports`, `assistantConversations`, `uploadedReferences` hanya memperbolehkan akses oleh `ownerId == request.auth.uid`. **Role `admin` tidak diberi izin `read` otomatis ke dokumen pribadi guru.**
- **Proteksi Self-Escalation:** Aturan `users/{userId}` menolak pembaruan apabila field `role` diubah oleh non-admin (`request.resource.data.role == resource.data.role`).
- **Koleksi Admin:** `aiConfigurations`, `systemSettings`, `adminAuditLogs`, `errorLogs`, `activityLogs` hanya dapat dikelola oleh `isAdmin()`.

---

## 3. Verifikasi Guard pada Produksi

- Akses langsung ke `https://bahanajarai.web.app/dashboard` dan `https://bahanajarai.web.app/admin` menyajikan SPA shell (`HTTP 200`), lalu `ProtectedRoute` / `AdminRoute` mencegah pemuatan halaman terproteksi tanpa token Firebase Auth yang valid.
- Unit test kebijakan keamanan di `functions/src/__tests__/security.test.ts` memverifikasi aturan ownership, non-escalation, dan isolasi data admin.
