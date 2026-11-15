import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PageStatus } from '../components/features/PageStatus';
import type { SiteContent } from '../types/content';
import { Footer } from './Footer';
import { Header } from './Header';

/**
 * Zolang de content laadt, mag een bezoeker geen "nog aan te leveren" zien:
 * dat is voor velden die na het laden écht leeg blijken, niet voor velden die
 * nog onderweg zijn. Anders flitsen die plaatsvervangers bij elke pagina even
 * voorbij.
 */

const EMPTY_SITE: SiteContent = {
  businessName: '',
  contact: { phone: '', email: '', area: '' },
  sameAs: [],
};

describe('de kop tijdens het laden', () => {
  it('toont geen plaatsvervanger voor de naam zolang de gegevens onderweg zijn', () => {
    render(<Header businessName="" pending />);

    expect(screen.queryByText(/nog aan te leveren/)).toBeNull();
  });

  it('toont de naam van het bouwen meteen', () => {
    render(<Header businessName="Meubelmakers Collectief Zeist" pending />);

    expect(screen.getByRole('link', { name: 'Meubelmakers Collectief Zeist' })).toBeDefined();
  });

  it('toont de plaatsvervanger wel als de naam na het laden echt leeg is', () => {
    render(<Header businessName="" />);

    expect(screen.getByText(/nog aan te leveren: bedrijfsnaam/)).toBeDefined();
  });
});

describe('de voettekst tijdens het laden', () => {
  it('toont rustige balken en geen plaatsvervangers', () => {
    render(<Footer fallbackName="Meubelmakers Collectief Zeist" />);

    expect(screen.queryByText(/nog aan te leveren/)).toBeNull();
    expect(screen.getAllByText('Meubelmakers Collectief Zeist').length).toBeGreaterThan(0);
    expect(screen.getByText('De contactgegevens worden geladen.')).toBeDefined();
  });

  it('toont de plaatsvervangers wel als de gegevens na het laden leeg zijn', () => {
    render(<Footer site={EMPTY_SITE} fallbackName="" />);

    expect(screen.getByText(/nog aan te leveren: telefoonnummer/)).toBeDefined();
  });
});

describe('het midden van de pagina tijdens het laden', () => {
  it('toont geen "Even geduld", maar meldt een schermlezer wel dat er geladen wordt', () => {
    render(<PageStatus state={{ status: 'loading' }} onRetry={() => undefined} />);

    expect(screen.queryByText(/even geduld/i)).toBeNull();
    expect(screen.getByRole('status').textContent).toContain('De inhoud wordt geladen.');
  });
});
