# EduDoc AI — Security & Privacy Architecture

## 1. Authentication & Authorization (RBAC)
- Firebase Authentication (Email/Password with Email Verification + Google Sign-In).
- Role (`user` | `admin`) is locked on creation (`role == 'user'`, `plan == 'free'`) in `firestore.rules`. Clients cannot self-escalate.
- Admin actions verify Firebase Auth Custom Claims (`request.auth.token.role == 'admin'`) and Firestore `users/{uid}.role` via Firebase Admin SDK.

## 2. Strict User Data Privacy Policy
- **Admins have ZERO default read access to private user content.**
- Firestore Security Rules enforce `isOwner(resource.data.ownerId)` ONLY on:
  - `documents`, `documentVersions`, `uploadedReferences`, `questionBankItems`, `academicSchedules`, `assistantConversations`, `userProfiles`, `userSettings`.
- Backend export (`exportDocument`) and section regeneration (`regenerateDocumentSection`) strictly enforce `docData.ownerId === ctx.uid`.
- Every administrative action is recorded in the immutable `adminAuditLogs` collection.

## 3. Storage & Upload Security
- `storage.rules` enforces strict per-user paths (`users/{uid}/avatar/*` max 5MB JPEG/PNG/WEBP; `users/{uid}/references/*` max 10MB PDF/DOCX/XLSX/TXT/MD; `users/{uid}/exports/*` backend-write-only, owner-read-only).

## 4. Student Data Privacy (Pseudonymization)
- `StudentReportsPage` requires explicit teacher privacy consent and pseudonymizes student names locally before calling Gemini AI.
