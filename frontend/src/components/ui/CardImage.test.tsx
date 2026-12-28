import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CardImage } from './CardImage';

function photo(): HTMLImageElement {
  return screen.getByRole<HTMLImageElement>('img');
}

function ratio(): number {
  return Number(photo().style.getPropertyValue('--photo-ratio'));
}

/** jsdom laadt geen foto's, dus de maten na het laden zetten we zelf. */
function finishLoading(width: number, height: number): void {
  Object.defineProperty(photo(), 'naturalWidth', { value: width });
  Object.defineProperty(photo(), 'naturalHeight', { value: height });
  fireEvent.load(photo());
}

describe('CardImage in zijn eigen verhouding', () => {
  it('houdt met de maten van de server al ruimte vrij voor de foto geladen is', () => {
    render(
      <CardImage
        src="/uploads/kast.webp"
        alt="Kast"
        shape="natural"
        size={{ width: 900, height: 1600 }}
      />,
    );

    expect(ratio()).toBeCloseTo(900 / 1600);
  });

  it('meet de foto zelf als de server de maten niet meestuurt', () => {
    render(<CardImage src="/uploads/kast.webp" alt="Kast" shape="natural" />);
    expect(photo().style.getPropertyValue('--photo-ratio')).toBe('');

    finishLoading(1200, 1600);

    expect(ratio()).toBeCloseTo(0.75);
  });

  /** Een telefoonfoto kan gedraaid opgeslagen zijn; alleen de browser weet dat. */
  it('laat wat de browser meet voorgaan', () => {
    render(
      <CardImage
        src="/uploads/kast.jpg"
        alt="Kast"
        shape="natural"
        size={{ width: 1600, height: 1200 }}
      />,
    );

    finishLoading(1200, 1600);

    expect(ratio()).toBeCloseTo(0.75);
  });

  it('laat een portret in de vaste verhouding', () => {
    render(
      <CardImage
        src="/uploads/lid.webp"
        alt="Lid"
        shape="portrait"
        size={{ width: 900, height: 1600 }}
      />,
    );

    expect(photo().style.getPropertyValue('--photo-ratio')).toBe('');
  });
});
