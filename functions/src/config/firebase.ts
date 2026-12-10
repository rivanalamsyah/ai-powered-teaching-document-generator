import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { getAuth } from 'firebase-admin/auth';
import { defineSecret } from 'firebase-functions/params';

if (getApps().length === 0) {
  initializeApp();
}

export const adminDb = getFirestore();
export const adminStorage = getStorage();
export const adminAuth = getAuth();

export const FUNCTION_REGION = 'asia-southeast2';
export const GEMINI_API_KEY: { value: () => string; name: string } = defineSecret('GEMINI_API_KEY');
