# EduDoc AI — Environment Setup, Deployment & Backup Strategy

## 1. Environment Setup
1. Copy `.env.example` to `apps/web/.env.local` and fill Firebase Web App credentials (`VITE_FIREBASE_*`).
2. Never commit `.env`, `.env.local`, `.secret.local`, or service account keys (protected by `.gitignore`).
3. Configure Gemini API Key in Google Secret Manager:
   ```bash
   firebase functions:secrets:set GEMINI_API_KEY
   ```

## 2. Production Deployment Steps (Firebase Project: `ajarinai`)
```bash
# 1. Install & build all workspaces
npm install
npm run build
npm run typecheck
npm test

# 2. Deploy Firestore Rules, Indexes & Storage Rules
firebase deploy --only firestore:rules,firestore:indexes,storage

# 3. Seed initial dynamic catalog (educationLevels, subjects, templates, aiConfigurations, systemSettings)
npm run seed

# 4. Deploy Cloud Functions v2 & Hosting
firebase deploy --only functions,hosting
```

## 3. Promoting the First Admin Account
Use Firebase Admin SDK or a one-time Cloud Shell script to set Custom Claims & Firestore role:
```js
await admin.auth().setCustomUserClaims(uid, { role: 'admin' });
await admin.firestore().doc(`users/${uid}`).update({ role: 'admin' });
```

## 4. Backup & Disaster Recovery Strategy
- **Firestore Automated Backups**: Enable Google Cloud Firestore scheduled exports (`gcloud firestore export gs://ajarinai-backups/firestore/$(date +%Y-%m-%d)`) via Cloud Scheduler daily, with 30-day retention lifecycle rule.
- **Point-in-Time Recovery (PITR)**: Enable Firestore PITR in Google Cloud Console for 7-day minute-level rollback.
- **Firebase Storage Versioning**: Enable Object Versioning on `ajarinai.firebasestorage.app` to protect against accidental deletions.
- **Recovery Drill**: Documented restore via `gcloud firestore import gs://ajarinai-backups/firestore/<date>` into a staging project before promoting to production.
