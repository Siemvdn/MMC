import type { Project } from '../types/content';

/** Een foto zoals de carrousel hem wil hebben. */
export interface ProjectPhoto {
  src: string;
  alt: string;
}

/**
 * Of een project meer te bieden heeft dan wat er al op de kaart staat: een
 * verhaal of extra foto's.
 *
 * Alleen dan is de kaart aan te klikken. Een venster met precies dezelfde
 * foto en tekst als de kaart zou de bezoeker niets nieuws laten zien.
 */
export function hasProjectDetails(project: Project): boolean {
  return (project.story ?? '').trim() !== '' || (project.photos ?? []).length > 0;
}

/**
 * Alle foto's van een project, in de volgorde van het projectvenster: de
 * hoofdfoto eerst, dan de extra foto's.
 */
export function projectPhotos(project: Project): ProjectPhoto[] {
  const cover =
    project.image !== null && project.image !== ''
      ? [{ src: project.image, alt: project.imageAlt }]
      : [];
  const extra = (project.photos ?? []).map((photo) => ({ src: photo.image, alt: photo.imageAlt }));

  return [...cover, ...extra];
}
