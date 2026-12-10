import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { GENERATOR_MODULE_IDS } from '@edudoc/shared';
import {
  getDefaultModuleFields,
  ModuleSpecificFields,
} from '@/components/generators/ModuleSpecificFields';
import { sanitizeDocumentHtml } from '@/lib/sanitize';

describe('EduDoc Web Module Forms & XSS Sanitizer', () => {
  it('renders dedicated pedagogical form controls for every single one of the 15 generators', () => {
    for (const moduleId of GENERATOR_MODULE_IDS) {
      const defaults = getDefaultModuleFields(moduleId);
      const { container, unmount } = render(
        <ModuleSpecificFields
          moduleId={moduleId}
          values={defaults}
          onChange={() => {}}
        />,
      );
      expect(container.querySelectorAll('input, select, textarea').length).toBeGreaterThan(0);
      unmount();
    }
  });

  it('strips XSS payloads (<script>, event handlers, javascript: URIs) while preserving safe formatting', () => {
    const dirty =
      '<h1>Modul Ajar</h1><script>alert(1)</script><p onclick="steal()">Aman</p><a href="javascript:alert(2)">Link</a>';
    const clean = sanitizeDocumentHtml(dirty);
    expect(clean).toContain('<h1>Modul Ajar</h1>');
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('javascript:');
  });
});
