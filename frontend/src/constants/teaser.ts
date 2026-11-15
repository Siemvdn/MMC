import type { TeaserSource } from '../types/content';
import type { PageSlug } from './routes';

/**
 * De pagina waar de items van een vooruitblik staan.
 *
 * Op één plek, want twee kanten hebben hem nodig: de vooruitblik zelf, die
 * daar zijn items ophaalt, en de bouwstap (`vite-seo.ts`), die dat verzoek al
 * in de HTML aankondigt zodat het meteen kan beginnen.
 */
export const TEASER_SOURCE_PAGE: Record<TeaserSource, PageSlug> = {
  members: 'over-ons',
  projects: 'projecten',
};
