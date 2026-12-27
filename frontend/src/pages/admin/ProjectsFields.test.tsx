import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '../../components/ui/ToastProvider';
import type { AdminSection } from '../../types/adminContent';
import type { Project, ProjectsSection } from '../../types/content';
import { ProjectsFields } from './ProjectsFields';

/** Een project zoals het al op de server stond: zonder verhaal en extra foto's. */
const oldProject: Project = {
  title: 'Eiken eettafel',
  maker: '',
  category: '',
  description: '',
  image: null,
  imageAlt: '',
};

function renderFields(project: Project, onChange: (section: AdminSection) => void): void {
  const section: ProjectsSection = {
    type: 'projects',
    background: 'light',
    heading: 'Projecten',
    intro: '',
    projects: [project],
  };

  render(
    <ToastProvider>
      <ProjectsFields
        section={section}
        fieldId="sectie"
        csrfToken="token"
        limits={{ story: 2000 }}
        choices={{}}
        onChange={onChange}
      />
    </ToastProvider>,
  );
}

/**
 * Het verhaal en de extra foto's in het beheer. Een project van vóór die
 * velden moet gewoon te bewerken zijn: de velden beginnen dan leeg.
 */
describe('de velden van een project', () => {
  it('toont een leeg verhaal en een knop voor extra foto’s bij een oud project', () => {
    renderFields(oldProject, vi.fn());

    const story = screen.getByLabelText<HTMLTextAreaElement>(/Uitgebreide tekst/);
    expect(story.value).toBe('');
    expect(screen.getByText('Foto toevoegen')).toBeDefined();
  });

  it('slaat een getypt verhaal op bij het project', () => {
    const onChange = vi.fn();
    renderFields(oldProject, onChange);

    fireEvent.change(screen.getByLabelText(/Uitgebreide tekst/), {
      target: { value: 'Zo is hij gemaakt.' },
    });

    const section = onChange.mock.calls[0]?.[0] as ProjectsSection;
    expect(section.projects[0]?.story).toBe('Zo is hij gemaakt.');
  });

  it('kan een extra foto naar voren schuiven', () => {
    const onChange = vi.fn();
    renderFields(
      {
        ...oldProject,
        photos: [
          { image: '/uploads/a.webp', imageAlt: 'A' },
          { image: '/uploads/b.webp', imageAlt: 'B' },
        ],
      },
      onChange,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Foto 2 naar voren' }));

    const section = onChange.mock.calls[0]?.[0] as ProjectsSection;
    expect(section.projects[0]?.photos?.map((photo) => photo.imageAlt)).toEqual(['B', 'A']);
  });
});
