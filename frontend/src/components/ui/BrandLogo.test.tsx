import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BrandLogo } from './BrandLogo';

describe('BrandLogo', () => {
  it('toont het geüploade logo, decoratief naast de bedrijfsnaam', () => {
    const { container } = render(<BrandLogo logo="/uploads/logo-mmc.png" />);
    const image = container.querySelector('img');

    expect(image?.getAttribute('src')).toBe('/uploads/logo-mmc.png');
    // Leeg alt: de naam staat er als tekst naast (CLAUDE.md §14).
    expect(image?.getAttribute('alt')).toBe('');
    expect(container.querySelector('svg')).toBeNull();
  });

  it('valt zonder logo terug op het standaardbeeldmerk', () => {
    for (const logo of [null, undefined, '']) {
      const { container, unmount } = render(<BrandLogo logo={logo} />);

      expect(container.querySelector('img')).toBeNull();
      expect(container.querySelector('svg')).not.toBeNull();
      unmount();
    }
  });

  it('laadt het logo in de kop meteen, en in de voettekst pas als het nodig is', () => {
    const { container: header } = render(<BrandLogo logo="/uploads/logo.png" eager />);
    const { container: footer } = render(<BrandLogo logo="/uploads/logo.png" tone="inverted" />);

    expect(header.querySelector('img')?.getAttribute('loading')).toBe('eager');
    expect(footer.querySelector('img')?.getAttribute('loading')).toBe('lazy');
  });
});
