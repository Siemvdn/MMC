import type { HtmlTagDescriptor, Plugin } from 'vite';

import contactContent from '../backend/storage/content/contact.json';
import homeContent from '../backend/storage/content/home.json';
import aboutContent from '../backend/storage/content/over-ons.json';
import privacyContent from '../backend/storage/content/privacy.json';
import projectsContent from '../backend/storage/content/projecten.json';
import termsContent from '../backend/storage/content/terms.json';
import { ROUTES, type PageSlug } from './src/constants/routes';
import { TEASER_SOURCE_PAGE } from './src/constants/teaser';
import type { TeaserSource } from './src/types/content';

/**
 * Kondigt in de HTML al aan welke content een pagina gaat ophalen.
 *
 * Zonder dit gebeurt het na elkaar: eerst de HTML, dan het JavaScript, en pas
 * als dat draait vraagt het de content op bij de API. Met een
 * `<link rel="preload">` begint de browser dat verzoek meteen bij het lezen van
 * de HTML, tegelijk met het JavaScript. Als React de content nodig heeft, is
 * die er meestal al, en zie je geen laadweergave (CLAUDE.md §12, §13).
 *
 * Een pagina met vooruitblikken (Home) haalt ook de pagina's op waar die
 * vooruitblikken naar verwijzen; die worden dus ook aangekondigd.
 */

const SECTIONS_BY_SLUG: Record<PageSlug, readonly object[]> = {
  home: homeContent.sections,
  'over-ons': aboutContent.sections,
  projecten: projectsContent.sections,
  contact: contactContent.sections,
  privacy: privacyContent.sections,
  terms: termsContent.sections,
};

function isTeaserSource(value: unknown): value is TeaserSource {
  return typeof value === 'string' && value in TEASER_SOURCE_PAGE;
}

/** De pagina's waar de vooruitblikken op deze pagina hun items vandaan halen. */
function teaserPages(sections: readonly object[]): PageSlug[] {
  return sections.flatMap((section) =>
    'type' in section &&
    section.type === 'teaser' &&
    'source' in section &&
    isTeaserSource(section.source)
      ? [TEASER_SOURCE_PAGE[section.source]]
      : [],
  );
}

/**
 * `as="fetch"` met `crossorigin`: dan hergebruikt de browser het antwoord voor
 * de `fetch()` van de pagina zelf. Zonder `crossorigin` zou hij het verzoek
 * gewoon nog een keer doen.
 */
function preloadTag(slug: PageSlug): HtmlTagDescriptor {
  return {
    tag: 'link',
    attrs: {
      rel: 'preload',
      href: `/api/content/${slug}`,
      as: 'fetch',
      crossorigin: 'anonymous',
    },
    injectTo: 'head',
  };
}

export function contentPreload(): Plugin {
  return {
    name: 'site-content-preload',
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        const route = ROUTES.find((candidate) =>
          context.path.replace(/^\//, '').startsWith(candidate.htmlFile),
        );

        if (route === undefined) {
          return { html, tags: [] };
        }

        const slugs = new Set([route.slug, ...teaserPages(SECTIONS_BY_SLUG[route.slug])]);

        return { html, tags: [...slugs].map(preloadTag) };
      },
    },
  };
}
