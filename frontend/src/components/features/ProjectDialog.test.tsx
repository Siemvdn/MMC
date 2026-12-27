import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { PageSections } from './PageSections';
import type { Project, ProjectsSection } from '../../types/content';

// De volgorde uit het beheer, zodat de tests voorspelbaar zijn.
vi.mock('../../hooks/useShuffled', () => ({
  useShuffled: vi.fn((items: readonly unknown[]) => [...items]),
}));

function project(overrides: Partial<Project> = {}): Project {
  return {
    title: 'Eiken eettafel',
    maker: 'Een lid',
    category: 'Tafel',
    description: 'Korte samenvatting.',
    image: '/uploads/tafel.webp',
    imageAlt: 'De tafel in de woonkamer',
    ...overrides,
  };
}

function renderProjects(projects: Project[]): void {
  const section: ProjectsSection = {
    type: 'projects',
    background: 'light',
    heading: 'Projecten',
    intro: '',
    projects,
  };

  render(<PageSections sections={[section]} />);
}

/**
 * Een project met extra foto's of een verhaal opent bij een klik een venster
 * met alle foto's en het verhaal. Zonder iets extra's is er niets om te
 * openen, en dus ook geen knop.
 */
describe('het projectvenster', () => {
  it('toont geen knop bij een project zonder verhaal of extra foto', () => {
    renderProjects([project()]);

    expect(screen.queryByRole('button', { name: /Bekijk project/ })).toBeNull();
  });

  it('toont ook geen knop bij projecten van vóór het verhaal en de extra foto’s', () => {
    renderProjects([project({ story: '   ', photos: [] })]);

    expect(screen.queryByRole('button', { name: /Bekijk project/ })).toBeNull();
  });

  it('opent met het verhaal en alle foto’s, de hoofdfoto eerst', () => {
    renderProjects([
      project({
        story: 'Gemaakt van één eikenstam.',
        photos: [{ image: '/uploads/detail.webp', imageAlt: 'Detail van het blad' }],
      }),
    ]);

    fireEvent.click(screen.getByRole('button', { name: 'Bekijk project: Eiken eettafel' }));

    const dialog = screen.getByRole('dialog', { name: 'Eiken eettafel' });
    expect(dialog.textContent).toContain('Gemaakt van één eikenstam.');
    expect(dialog.textContent).toContain('1 / 2');
    expect(screen.getAllByRole('img', { name: 'De tafel in de woonkamer' })).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'Volgende foto' }));
    expect(screen.getByRole('img', { name: 'Detail van het blad' })).toBeDefined();
  });

  it('toont de samenvatting als er alleen extra foto’s zijn', () => {
    renderProjects([
      project({ photos: [{ image: '/uploads/detail.webp', imageAlt: 'Detail van het blad' }] }),
    ]);

    fireEvent.click(screen.getByRole('button', { name: /Bekijk project/ }));

    expect(screen.getByRole('dialog').textContent).toContain('Korte samenvatting.');
  });

  it('sluit met de sluitknop', () => {
    renderProjects([project({ story: 'Een verhaal.' })]);

    fireEvent.click(screen.getByRole('button', { name: /Bekijk project/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Sluiten' }));

    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
