import { httpsCallable } from 'firebase/functions';
import { auth, functions } from '@/config/firebase';

export const BACKEND_MODE: 'http' | 'firebase-functions' =
  import.meta.env.VITE_BACKEND_MODE === 'firebase-functions' ? 'firebase-functions' : 'http';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787').replace(/\/$/, '');

export const IS_FIREBASE_STORAGE_ENABLED = import.meta.env.VITE_ENABLE_FIREBASE_STORAGE === 'true';

export async function callBackend<TReq = unknown, TRes = unknown>(
  action: string,
  payload?: TReq,
): Promise<TRes> {
  if (BACKEND_MODE === 'firebase-functions') {
    const fn = httpsCallable<TReq, TRes>(functions, action);
    const result = await fn(payload as TReq);
    return result.data;
  }

  // Spark Plan compatible HTTP API mode (authenticated with Firebase ID Token)
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Sesi autentikasi tidak ditemukan. Silakan masuk kembali.');
  }
  const idToken = await currentUser.getIdToken();

  const response = await fetch(`${API_BASE_URL}/api/${action}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(payload ?? {}),
  });

  const data = (await response.json().catch(() => ({}))) as TRes & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || `Permintaan gagal (${response.status}). Pastikan Spark API server aktif.`);
  }
  return data;
}

export function downloadBase64File(base64Data: string, mimeType: string, fileName: string): void {
  const binary = atob(base64Data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

export function compressImageToDataUrl(file: File, maxDim = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas tidak tersedia.'));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Gagal memproses gambar profil.'));
    };
    img.src = objectUrl;
  });
}
