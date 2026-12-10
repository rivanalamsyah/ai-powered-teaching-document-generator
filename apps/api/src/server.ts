import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import ExcelJS from 'exceljs';
import mammoth from 'mammoth';
import pdfParse from 'pdf-parse';
import { z } from 'zod';
import {
  exportRequestSchema,
  MODULE_REGISTRY,
  renderNormalizedModelToHtml,
  type ExportFormat,
  type TeachingDocument,
  type UserRecord,
} from '@edudoc/shared';

// Load local apps/api/.env if present (never committed to git)
function loadDotEnv() {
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

// Initialize Firebase Admin SDK (100% compatible with Firebase Spark Plan!)
if (getApps().length === 0) {
  const saJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (saJson) {
    initializeApp({
      credential: cert(JSON.parse(saJson)),
      projectId: process.env.FIREBASE_PROJECT_ID || 'ajarinai',
    });
  } else {
    initializeApp({
      projectId: process.env.FIREBASE_PROJECT_ID || 'ajarinai',
    });
  }
}

const adminAuth = getAuth();
const adminDb = getFirestore();

// Dynamically import shared backend engines compiled from functions/lib
import { runDocumentGenerationEngine } from '../../../functions/lib/engine/generationEngine.js';
import {
  runRefineDocumentText,
  runRegenerateDocumentSection,
  runRegenerateSingleQuestion,
  runTeachingAssistantChat,
} from '../../../functions/lib/engine/assistantEngine.js';
import { deleteUserAccountEngine } from '../../../functions/lib/engine/accountService.js';
import {
  adminGetDashboardAnalytics,
  adminGetPlatformConfigs,
  adminSaveAIConfig,
  adminSavePromptTemplate,
  adminSaveSystemSettings,
  adminUpdateUserAccount,
} from '../../../functions/lib/engine/adminService.js';
import { renderDocxBuffer } from '../../../functions/lib/exporters/docxRenderer.js';
import { renderPdfBuffer } from '../../../functions/lib/exporters/pdfRenderer.js';
import { renderXlsxBuffer } from '../../../functions/lib/exporters/xlsxRenderer.js';
import { renderPptxBuffer } from '../../../functions/lib/exporters/pptxRenderer.js';
import { recordExportMetrics } from '../../../functions/lib/middleware/security.js';
import { createAIProvider } from '../../../functions/lib/ai/geminiProvider.js';
import { getAIConfigForModule } from '../../../functions/lib/ai/configService.js';
import { runDocumentQualityReview } from '../../../functions/lib/quality-engine/qualityReviewer.js';

const PORT = Number(process.env.PORT || 8787);
const ALLOWED_ORIGINS = (
  process.env.CORS_ORIGIN ||
  'http://localhost:5173,http://127.0.0.1:5173,https://bahanajarai.web.app,https://bahanajarai.firebaseapp.com,https://ajarinai.web.app,https://ajarinai.firebaseapp.com'
)
  .split(',')
  .map((s) => s.trim());

const MIME_MAP: Record<ExportFormat, string> = {
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  html: 'text/html; charset=utf-8',
};

function setCorsHeaders(req: IncomingMessage, res: ServerResponse) {
  const origin = req.headers.origin || '';
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
}

function sendJson(res: ServerResponse, statusCode: number, data: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

async function readJsonBody(req: IncomingMessage, maxBytes = 15 * 1024 * 1024): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Ukuran payload melebihi batas maksimal 15 MB.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf-8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw) as Record<string, unknown>);
      } catch {
        reject(new Error('Body permintaan bukan JSON yang valid.'));
      }
    });
    req.on('error', reject);
  });
}

async function verifyBearerUser(req: IncomingMessage) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw Object.assign(new Error('Token autentikasi Firebase diperlukan.'), { statusCode: 401 });
  }
  const idToken = authHeader.slice(7).trim();
  const decoded = await adminAuth.verifyIdToken(idToken);
  const userSnap = await adminDb.collection('users').doc(decoded.uid).get();
  const userData = userSnap.exists ? (userSnap.data() as Partial<UserRecord>) : {};

  if (userData.status === 'suspended' || userData.status === 'deleted') {
    throw Object.assign(new Error('Akun Anda sedang dinonaktifkan.'), { statusCode: 403 });
  }

  return {
    uid: decoded.uid,
    email: userData.email ?? decoded.email ?? '',
    role: (decoded.role === 'admin' || userData.role === 'admin' ? 'admin' : 'user') as 'user' | 'admin',
    plan: (userData.plan ?? 'free') as 'free' | 'pro' | 'institution',
  };
}

const directRefSchema = z.object({
  fileName: z.string().min(1).max(200),
  mimeType: z.string().min(1),
  category: z.string().default('Kurikulum & CP'),
  base64Data: z.string().min(10),
});

async function handleSparkExport(uid: string, rawInput: unknown) {
  const parsed = exportRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw Object.assign(new Error(parsed.error.message), { statusCode: 400 });
  }
  const { documentId, format } = parsed.data;
  const snap = await adminDb.collection('documents').doc(documentId).get();
  if (!snap.exists) {
    throw Object.assign(new Error('Dokumen tidak ditemukan.'), { statusCode: 404 });
  }
  const docData = snap.data() as TeachingDocument;
  if (docData.ownerId !== uid) {
    throw Object.assign(new Error('Anda tidak memiliki izin mengekspor dokumen ini.'), { statusCode: 403 });
  }

  let fileBuffer: Buffer;
  switch (format) {
    case 'docx':
      fileBuffer = await renderDocxBuffer(docData.normalizedModel);
      break;
    case 'pdf':
      fileBuffer = await renderPdfBuffer(docData.normalizedModel);
      break;
    case 'xlsx':
      fileBuffer = await renderXlsxBuffer(docData.normalizedModel);
      break;
    case 'pptx':
      fileBuffer = await renderPptxBuffer(docData.normalizedModel);
      break;
    case 'html': {
      const html = `<!doctype html><html lang="id"><head><meta charset="UTF-8"/><title>${docData.title}</title></head><body>${docData.htmlContent || renderNormalizedModelToHtml(docData.normalizedModel)}</body></html>`;
      fileBuffer = Buffer.from(html, 'utf-8');
      break;
    }
  }

  // Binary validation
  if (format === 'pdf' && fileBuffer.subarray(0, 4).toString('utf8') !== '%PDF') {
    throw new Error('Validasi biner PDF gagal.');
  }
  if ((format === 'docx' || format === 'xlsx' || format === 'pptx') && fileBuffer.subarray(0, 2).toString('utf8') !== 'PK') {
    throw new Error(`Validasi biner ${format.toUpperCase()} gagal.`);
  }

  const safeTitle = docData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60) || 'edudoc';
  const fileName = `${safeTitle}.${format}`;

  await recordExportMetrics(uid);

  return {
    format,
    fileName,
    mimeType: MIME_MAP[format],
    sizeBytes: fileBuffer.length,
    base64Data: fileBuffer.toString('base64'),
    storagePath: '',
    downloadUrl: '',
  };
}

async function handleSparkReferenceUpload(uid: string, rawInput: unknown, geminiApiKey: string) {
  const parsed = directRefSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw Object.assign(new Error(parsed.error.message), { statusCode: 400 });
  }
  const { fileName, mimeType, category, base64Data } = parsed.data;
  const buffer = Buffer.from(base64Data, 'base64');
  if (buffer.length > 10 * 1024 * 1024) {
    throw Object.assign(new Error('Ukuran file maksimal 10 MB.'), { statusCode: 400 });
  }

  let extractedText = '';
  let pageCount = 1;
  const lower = fileName.toLowerCase();

  if (mimeType === 'application/pdf' || lower.endsWith('.pdf')) {
    const res = await pdfParse(buffer);
    extractedText = res.text ?? '';
    pageCount = res.numpages || 1;
  } else if (lower.endsWith('.docx')) {
    const res = await mammoth.extractRawText({ buffer });
    extractedText = res.value ?? '';
    pageCount = Math.max(1, Math.ceil(extractedText.length / 2500));
  } else if (lower.endsWith('.xlsx')) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);
    const sheets: string[] = [];
    wb.eachSheet((s) => {
      const rows: string[] = [];
      s.eachRow((r) => {
        if (Array.isArray(r.values)) {
          const cells = r.values.slice(1).map((v) => (v == null ? '' : String(v))).filter(Boolean);
          if (cells.length > 0) rows.push(cells.join(' | '));
        }
      });
      if (rows.length > 0) sheets.push(`[Sheet: ${s.name}]\n${rows.join('\n')}`);
    });
    extractedText = sheets.join('\n\n');
    pageCount = Math.max(1, wb.worksheets.length);
  } else {
    extractedText = buffer.toString('utf-8');
  }

  const trimmedText = extractedText.replace(/\s+\n/g, '\n').trim().slice(0, 60_000);
  let summary = trimmedText.slice(0, 400);
  let keyTopics: string[] = [];

  if (geminiApiKey && trimmedText.length > 20) {
    try {
      const aiConfig = await getAIConfigForModule('reference-reader');
      const ai = createAIProvider(geminiApiKey);
      const aiRes = await ai.generateStructuredJson({
        systemInstruction: 'Ringkas dokumen pendidikan berikut dalam Bahasa Indonesia dan ekstrak 5-10 topik kunci. Kembalikan JSON: {"summary": "string", "keyTopics": ["string"]}.',
        prompt: `File: ${fileName}\n\n${trimmedText.slice(0, 15_000)}`,
        config: { ...aiConfig, temperature: 0.3, maxOutputTokens: 2048 },
      });
      const json = JSON.parse(aiRes.text.replace(/```json|```/g, '').trim()) as { summary?: string; keyTopics?: string[] };
      if (json.summary) summary = json.summary;
      if (Array.isArray(json.keyTopics)) keyTopics = json.keyTopics;
    } catch {
      // Keep extracted fallback summary
    }
  }

  const now = new Date().toISOString();
  const refDoc = await adminDb.collection('uploadedReferences').add({
    ownerId: uid,
    createdBy: uid,
    fileName,
    category,
    mimeType,
    sizeBytes: buffer.length,
    storagePath: '',
    extractedText: trimmedText,
    summary,
    keyTopics,
    pageCount,
    status: 'ready',
    createdAt: now,
    updatedAt: now,
    metadata: { mode: 'spark-direct-extract' },
  });

  return { referenceId: refDoc.id, status: 'ready' };
}

const server = http.createServer(async (req, res) => {
  setCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = url.pathname;

  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, {
      status: 'ok',
      mode: 'spark-compatible-api',
      registeredModules: MODULE_REGISTRY.length,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      timestamp: new Date().toISOString(),
    });
  }

  if (req.method !== 'POST' || !pathname.startsWith('/api/')) {
    return sendJson(res, 404, { error: 'Endpoint tidak ditemukan.' });
  }

  try {
    const ctx = await verifyBearerUser(req);
    const body = await readJsonBody(req);
    const geminiKey = process.env.GEMINI_API_KEY || '';
    const action = pathname.replace('/api/', '');

    switch (action) {
      case 'generateDocument':
        return sendJson(res, 200, await runDocumentGenerationEngine({ ctx, rawInput: body, geminiApiKey: geminiKey }));
      case 'exportDocument':
        return sendJson(res, 200, await handleSparkExport(ctx.uid, body));
      case 'processReferenceUpload':
        return sendJson(res, 200, await handleSparkReferenceUpload(ctx.uid, body, geminiKey));
      case 'chatTeachingAssistant':
        return sendJson(res, 200, await runTeachingAssistantChat({ ctx, rawInput: body, geminiApiKey: geminiKey }));
      case 'refineDocumentText':
        return sendJson(res, 200, await runRefineDocumentText({ ctx, rawInput: body, geminiApiKey: geminiKey }));
      case 'regenerateDocumentSection':
        return sendJson(res, 200, await runRegenerateDocumentSection({ ctx, rawInput: body, geminiApiKey: geminiKey }));
      case 'regenerateSingleQuestion':
        return sendJson(res, 200, await runRegenerateSingleQuestion({ ctx, rawInput: body, geminiApiKey: geminiKey }));
      case 'reviewDocumentQuality':
        return sendJson(
          res,
          200,
          await runDocumentQualityReview({
            ctx,
            documentId: String(body.documentId ?? ''),
            geminiApiKey: geminiKey,
          }),
        );
      case 'deleteUserAccount':
        return sendJson(
          res,
          200,
          await deleteUserAccountEngine({
            ctx,
            confirmationText: String(body.confirmationText ?? ''),
          }),
        );
      // Admin endpoints
      case 'adminGetAnalytics':
      case 'adminUpdateUser':
      case 'adminGetConfigs':
      case 'adminSaveAIConfiguration':
      case 'adminSavePrompt':
      case 'adminSaveSettings': {
        if (ctx.role !== 'admin') {
          return sendJson(res, 403, { error: 'Akses ditolak. Hanya administrator yang diizinkan.' });
        }
        if (action === 'adminGetAnalytics') return sendJson(res, 200, await adminGetDashboardAnalytics(ctx));
        if (action === 'adminGetConfigs') return sendJson(res, 200, await adminGetPlatformConfigs());
        if (action === 'adminUpdateUser') {
          return sendJson(
            res,
            200,
            await adminUpdateUserAccount({
              admin: ctx,
              targetUid: String(body.targetUid ?? ''),
              status: body.status as 'active' | 'suspended' | undefined,
              role: body.role as 'user' | 'admin' | undefined,
              plan: body.plan as 'free' | 'pro' | 'institution' | undefined,
              reason: typeof body.reason === 'string' ? body.reason : undefined,
            }),
          );
        }
        if (action === 'adminSaveAIConfiguration') return sendJson(res, 200, await adminSaveAIConfig(ctx, body));
        if (action === 'adminSavePrompt') return sendJson(res, 200, await adminSavePromptTemplate(ctx, body));
        if (action === 'adminSaveSettings') return sendJson(res, 200, await adminSaveSystemSettings(ctx, body));
        return sendJson(res, 404, { error: `Admin action "${action}" tidak dikenal.` });
      }
      default:
        return sendJson(res, 404, { error: `Action "${action}" tidak dikenal.` });
    }
  } catch (err) {
    const statusCode = (err as { statusCode?: number })?.statusCode || 500;
    const message = err instanceof Error ? err.message : 'Terjadi kesalahan server.';
    return sendJson(res, statusCode, { error: message });
  }
});

server.listen(PORT, () => {
  console.log(`[EduDoc AI Spark API] Running on http://localhost:${PORT}`);
});
