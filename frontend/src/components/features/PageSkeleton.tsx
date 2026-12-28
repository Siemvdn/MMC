import { Container } from '../ui/Container';
import { VisuallyHidden } from '../ui/VisuallyHidden';
import skeleton from '../ui/Skeleton.module.css';
import styles from './PageSkeleton.module.css';

/**
 * Wat er in het midden van een pagina staat zolang de content laadt: de
 * vorm van een paginakop in rustige vlakken, geen melding.
 *
 * Verschijnt pas na een korte vertraging (zie Skeleton.module.css). Bij een
 * snelle verbinding is de content er dan al en zie je hier niets van; bij een
 * trage verbinding zie je de vorm van de pagina in plaats van een lege plek
 * of de tekst "Even geduld". Een schermlezer hoort wel meteen dat er geladen
 * wordt (CLAUDE.md §7, §14).
 */
export function PageSkeleton() {
  return (
    <div role="status" className={styles.page}>
      <VisuallyHidden>De inhoud wordt geladen.</VisuallyHidden>

      <section className={`${styles.section} ${skeleton.reveal}`} aria-hidden="true">
        <Container>
          <div className={styles.hero}>
            <div className={styles.body}>
              <span className={`${skeleton.bar} ${styles.kicker}`} />
              <span className={`${skeleton.bar} ${styles.heading}`} />
              <span className={`${skeleton.bar} ${styles.headingShort}`} />
              <span className={`${skeleton.bar} ${styles.line}`} />
              <span className={`${skeleton.bar} ${styles.lineShort}`} />
            </div>
            <span className={styles.photo} />
          </div>
        </Container>
      </section>
    </div>
  );
}
