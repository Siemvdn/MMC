import type { HeadingLevel } from '../ui/Heading';
import type { ContentSection, HeroSection } from '../../types/content';
import styles from './Sections.module.css';

/** Wat elk sectiecomponent van PageSections meekrijgt. */
export interface SectionComponentProps<T> {
  section: T;
  level: HeadingLevel;
  /**
   * Waarde voor `data-section-index`; `undefined` laat het attribuut helemaal
   * weg, want React slaat undefined-attributen over.
   */
  marker?: string;
  /** Of deze sectie het getinte vlak krijgt. Kiest de beheerder per sectie. */
  banded: boolean;
}

/**
 * Of een paginakop als brede foto getoond wordt. Zonder foto valt een banner
 * terug op de gewone kop, dus de keuze alleen is niet genoeg.
 */
export function isPhotoBanner(section: HeroSection): boolean {
  return section.layout === 'banner' && section.image !== null && section.image !== '';
}

/**
 * Of een sectie onderaan een zichtbare rand heeft: een foto of een getinte
 * band. Wat eronder komt, heeft dan zelf ruimte erboven nodig.
 */
export function endsWithEdge(section: ContentSection): boolean {
  return section.background === 'tinted' || (section.type === 'hero' && isPhotoBanner(section));
}

/** De opmaakklasse van een sectie, met of zonder getinte achtergrond. */
export function sectionClass(banded: boolean): string {
  return banded ? `${styles.section} ${styles.band}` : (styles.section ?? '');
}
