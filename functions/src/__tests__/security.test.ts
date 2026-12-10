import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { buildModulePrompt } from '../ai/prompts/modulePrompts.js';

describe('Security Rules Policy & Dynamic Prompt Tests', () => {
  const rulesPath = path.resolve(process.cwd(), '../firestore.rules');
  const rulesContent = fs.readFileSync(rulesPath, 'utf-8');

  it('enforces strict owner-only read access on private user collections (no admin bypass)', () => {
    const privateCollections = [
      'documents',
      'documentVersions',
      'uploadedReferences',
      'questionBankItems',
      'academicSchedules',
      'assistantConversations',
    ];

    for (const col of privateCollections) {
      const regex = new RegExp(`match /${col}/\\{[^}]+\\}\\s*\\{([\\s\\S]*?)\\}`, 'm');
      const match = rulesContent.match(regex);
      expect(match, `Rule block for ${col} should exist`).toBeTruthy();
      expect(match![1]).toContain('allow read: if isOwner(resource.data.ownerId);');
      expect(match![1]).not.toContain('isAdmin()');
    }
  });

  it('prevents users from self-escalating role or plan in users collection', () => {
    expect(rulesContent).toContain("request.resource.data.role == 'user'");
    expect(rulesContent).toContain('request.resource.data.role == resource.data.role');
    expect(rulesContent).toContain('request.resource.data.plan == resource.data.plan');
  });

  it('supports Firebase Auth Custom Claims for admin verification', () => {
    expect(rulesContent).toContain("request.auth.token.role == 'admin'");
  });

  it('applies admin dynamic prompt override without modifying source code', () => {
    const result = buildModulePrompt({
      moduleType: 'modul-ajar',
      payload: { topic: 'Aljabar', subject: 'Matematika', language: 'id' },
      dynamicOverride: {
        roleInstruction: 'Pakar Khusus Sekolah Menengah Kejuruan TeFa.',
        pedagogicalGuidelines: 'Fokuskan pada proyek industri nyata dan K3.',
      },
    });
    expect(result.systemInstruction).toContain('Pakar Khusus Sekolah Menengah Kejuruan TeFa.');
    expect(result.systemInstruction).toContain('Fokuskan pada proyek industri nyata dan K3.');
  });
});
