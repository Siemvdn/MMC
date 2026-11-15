import type { ReactNode } from 'react';

import type { PageSlug } from '../constants/routes';
import { BUILD_BUSINESS_NAME } from '../constants/site';
import type { SiteContent } from '../types/content';
import { Footer } from './Footer';
import { Header } from './Header';
import styles from './PageLayout.module.css';

export interface PageLayoutProps {
  /** Ontbreekt op de 404-pagina: die hoort bij geen enkele menukeuze. */
  currentSlug?: PageSlug;
  /**
   * Ontbreekt zolang de content nog laadt of een fout gaf. De header en
   * footer worden dan toch getoond, want de navigatie moet ook werken als het
   * laden mislukt: met de bedrijfsnaam van het bouwen en verder lege plekken.
   * Nooit met de plaatsvervangers voor "nog aan te leveren" — die zijn voor
   * velden die na het laden écht leeg blijken, niet voor velden die nog
   * onderweg zijn.
   */
  site?: SiteContent;
  children: ReactNode;
}

const MAIN_ID = 'inhoud';

export function PageLayout({ currentSlug, site, children }: PageLayoutProps) {
  return (
    <div className={styles.page}>
      <a href={`#${MAIN_ID}`} className={styles.skipLink}>
        Naar de inhoud
      </a>

      <Header
        businessName={site?.businessName ?? BUILD_BUSINESS_NAME}
        logo={site?.logo ?? null}
        pending={site === undefined}
        currentSlug={currentSlug}
      />

      {/*
        Precies één <main> per pagina, en de inhoud zit erin. Schermlezers en
        de overslaan-link gebruiken dit als het beginpunt (CLAUDE.md §7, §14).
      */}
      <main id={MAIN_ID} className={styles.main}>
        {children}
      </main>

      <Footer site={site} fallbackName={BUILD_BUSINESS_NAME} />
    </div>
  );
}
