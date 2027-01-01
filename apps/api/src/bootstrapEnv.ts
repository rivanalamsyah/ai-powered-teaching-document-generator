import fs from 'node:fs';
import path from 'node:path';
import { cert, getApps, initializeApp } from 'firebase-admin/app';

/**
 * Load local apps/api/.env and initialize Firebase Admin SDK before any
 * static ESM imports from functions/lib run their own initializeApp() fallback.
 */
function loadDotEnv(): void {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadDotEnv();

const projectId = process.env.FIREBASE_PROJECT_ID || 'ajarinai';
if (!process.env.GOOGLE_CLOUD_PROJECT) {
  process.env.GOOGLE_CLOUD_PROJECT = projectId;
}
if (!process.env.GCLOUD_PROJECT) {
  process.env.GCLOUD_PROJECT = projectId;
}

if (getApps().length === 0) {
  const saJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (saJson) {
    initializeApp({
      credential: cert(JSON.parse(saJson)),
      projectId,
    });
  } else {
    initializeApp({ projectId });
  }
}
