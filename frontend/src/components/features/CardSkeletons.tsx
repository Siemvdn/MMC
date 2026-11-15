import { CardImage, type CardImageShape } from '../ui/CardImage';
import { VisuallyHidden } from '../ui/VisuallyHidden';
import skeleton from '../ui/Skeleton.module.css';
import styles from './Collections.module.css';

export interface CardSkeletonsProps {
  count: number;
  shape: CardImageShape;
  /** De klasse van het raster, zodat de lege kaarten precies zo staan als de echte. */
  gridClassName?: string;
  /** Wat een schermlezer hoort, bijvoorbeeld "De leden worden geladen." */
  label: string;
}

/**
 * Lege kaarten op de plek van leden of projecten die nog laden.
 *
 * Verschijnen pas na een korte vertraging, net als de laadweergave van een
 * pagina (zie Skeleton.module.css), zodat een snelle verbinding er niets van
 * merkt.
 */
export function CardSkeletons({ count, shape, gridClassName, label }: CardSkeletonsProps) {
  return (
    <div role="status">
      <VisuallyHidden>{label}</VisuallyHidden>

      <ul className={`${styles.grid} ${gridClassName ?? ''} ${skeleton.reveal}`} aria-hidden="true">
        {Array.from({ length: count }, (_unused, index) => (
          <li key={index} className={styles.card}>
            <CardImage src={null} alt="" shape={shape} />
            <span className={`${skeleton.bar} ${styles.skeletonTitle}`} />
            <span className={`${skeleton.bar} ${styles.skeletonMeta}`} />
          </li>
        ))}
      </ul>
    </div>
  );
}
