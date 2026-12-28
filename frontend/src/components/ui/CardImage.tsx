import { useState, type CSSProperties } from 'react';

import type { ImageSize } from '../../types/content';
import styles from './CardImage.module.css';

/**
 * Staand voor een portret, liggend voor een lege kaart, en `natural` voor een
 * foto die helemaal in beeld moet blijven, staand of liggend.
 */
export type CardImageShape = 'portrait' | 'landscape' | 'natural';

export interface CardImageProps {
  src: string | null;
  alt: string;
  shape: CardImageShape;
  /** De afmetingen van de foto, als de server die kent. Alleen van belang bij `natural`. */
  size?: ImageSize;
  /** Extra opmaak van de plek waar de foto staat, bijvoorbeeld zonder afronding. */
  className?: string;
}

/**
 * De foto bovenaan een kaart.
 *
 * Een portret krijgt altijd dezelfde verhouding, zodat een rij leden recht
 * blijft. Een projectfoto houdt zijn eigen verhouding: van een hoge kast mag
 * niet de helft wegvallen omdat het vak toevallig liggend is.
 *
 * Anders dan Figure toont dit zónder foto wél iets: een leeg vlak in de
 * houttint van het design. In een raster van leden zou een kaart zonder foto
 * anders korter zijn dan de rest, en dan loopt de hele rij scheef. Het vlak
 * is decoratief en dus onzichtbaar voor een schermlezer.
 *
 * Deze foto's staan altijd onder de vouw en laden dus lui (CLAUDE.md §12).
 */
export function CardImage({ src, alt, shape, size, className }: CardImageProps) {
  const [measured, setMeasured] = useState<ImageSize | null>(null);
  const frameClass = [styles.frame, styles[shape], className].filter(Boolean).join(' ');

  if (src === null || src === '') {
    return <div className={`${frameClass} ${styles.empty}`} aria-hidden="true" />;
  }

  if (shape !== 'natural') {
    return <img className={frameClass} src={src} alt={alt} loading="lazy" decoding="async" />;
  }

  return (
    <img
      className={frameClass}
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      style={ratioStyle(measured ?? size)}
      /*
       * De maten van de server houden de ruimte vrij tijdens het laden. Wat
       * de browser daarna zelf meet gaat voor: een foto rechtstreeks van een
       * telefoon kan gedraaid opgeslagen zijn, en alleen de browser weet dat.
       * In het voorbeeld in het beheer ontbreken de maten van de server.
       */
      onLoad={(event) => {
        const { naturalWidth: width, naturalHeight: height } = event.currentTarget;

        if (width > 0 && height > 0) {
          setMeasured({ width, height });
        }
      }}
    />
  );
}

/** Geeft de verhouding door aan de CSS, die er zelf de maten uit afleidt. */
function ratioStyle(size: ImageSize | undefined): CSSProperties | undefined {
  return size === undefined
    ? undefined
    : ({ '--photo-ratio': String(size.width / size.height) } as CSSProperties);
}
