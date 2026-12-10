import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { GENERATOR_MODULE_IDS } from '@edudoc/shared';
import {
  getDefaultModuleFields,
  ModuleSpecificFields,
} from '@/components/generators/ModuleSpecificFields';

describe('EduDoc Web Module Forms', () => {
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
});
