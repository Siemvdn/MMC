import { describe, expect, it } from 'vitest';

import { hasProjectDetails, projectPhotos } from './projectDetails';
import type { Project } from '../types/content';

function project(overrides: Partial<Project> = {}): Project {
  return {
    title: 'Kast',
    maker: '',
    category: '',
    description: '',
    image: '/uploads/kast.webp',
    imageAlt: 'De kast',
    ...overrides,
  };
}

describe('hasProjectDetails', () => {
  it('is onwaar zonder verhaal en extra foto’s, ook als die velden ontbreken', () => {
    expect(hasProjectDetails(project())).toBe(false);
    expect(hasProjectDetails(project({ story: ' \n ', photos: [] }))).toBe(false);
  });

  it('is waar met een verhaal of met een extra foto', () => {
    expect(hasProjectDetails(project({ story: 'Zo ging het.' }))).toBe(true);
    expect(
      hasProjectDetails(project({ photos: [{ image: '/uploads/a.webp', imageAlt: 'A' }] })),
    ).toBe(true);
  });
});

describe('projectPhotos', () => {
  it('zet de hoofdfoto vóór de extra foto’s', () => {
    const photos = projectPhotos(
      project({ photos: [{ image: '/uploads/a.webp', imageAlt: 'A' }] }),
    );

    expect(photos).toEqual([
      { src: '/uploads/kast.webp', alt: 'De kast' },
      { src: '/uploads/a.webp', alt: 'A' },
    ]);
  });

  it('slaat een ontbrekende hoofdfoto over', () => {
    const photos = projectPhotos(
      project({ image: null, photos: [{ image: '/uploads/a.webp', imageAlt: 'A' }] }),
    );

    expect(photos).toEqual([{ src: '/uploads/a.webp', alt: 'A' }]);
  });
});
