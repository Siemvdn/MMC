import { describe, expect, it } from 'vitest';

import { endsWithEdge } from './sectionShared';
import type { HeroSection, ProseSection } from '../../types/content';

function hero(overrides: Partial<HeroSection> = {}): HeroSection {
  return {
    type: 'hero',
    background: 'light',
    kicker: '',
    heading: 'Contact',
    text: '',
    image: '/uploads/werkplaats.webp',
    imageAlt: 'De werkplaats',
    layout: 'banner',
    textColor: 'light',
    actions: [],
    ...overrides,
  };
}

const prose: ProseSection = {
  type: 'prose',
  background: 'light',
  heading: 'Tekst',
  text: '',
  image: null,
  imageAlt: '',
  imagePosition: 'right',
};

/**
 * Bepaalt of het contactformulier ruimte erboven krijgt. Zonder die ruimte
 * plakt het tegen de foto of de getinte band erboven.
 */
describe('endsWithEdge', () => {
  it('ziet een brede foto als rand', () => {
    expect(endsWithEdge(hero())).toBe(true);
  });

  it('ziet een banner zonder foto niet als rand: die wordt een gewone kop', () => {
    expect(endsWithEdge(hero({ image: null }))).toBe(false);
  });

  it('ziet een getinte band als rand', () => {
    expect(endsWithEdge({ ...prose, background: 'tinted' })).toBe(true);
  });

  it('ziet een lichte sectie zonder foto niet als rand', () => {
    expect(endsWithEdge(prose)).toBe(false);
    expect(endsWithEdge(hero({ layout: 'beside' }))).toBe(false);
  });
});
