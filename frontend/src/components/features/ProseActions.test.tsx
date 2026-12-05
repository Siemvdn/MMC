import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PageSections } from './PageSections';
import type { ProseSection } from '../../types/content';

function prose(overrides: Partial<ProseSection> = {}): ProseSection {
  return {
    type: 'prose',
    background: 'light',
    heading: 'Maak kennis met onze leden',
    text: 'Een korte tekst.',
    image: null,
    imageAlt: '',
    imagePosition: 'right',
    ...overrides,
  };
}

describe('knoppen onder een tekstblok', () => {
  it('toont een knop naar de Over ons-pagina', () => {
    render(
      <PageSections
        sections={[prose({ actions: [{ label: 'Bekijk alle leden', target: 'over-ons' }] })]}
      />,
    );

    expect(screen.getByRole('link', { name: 'Bekijk alle leden' }).getAttribute('href')).toBe(
      '/over-ons',
    );
  });

  it('werkt ook voor een tekstblok zonder knoppen, van vóór dit veld', () => {
    render(<PageSections sections={[prose()]} />);

    expect(screen.queryByRole('link')).toBeNull();
  });
});
