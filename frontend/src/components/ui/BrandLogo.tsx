import { BrandMark } from './BrandMark';
import styles from './BrandLogo.module.css';

export interface BrandLogoProps {
  /** Het geüploade logo uit site.json, of `null`/leeg voor het standaardbeeldmerk. */
  logo?: string | null;
  /** `inverted` voor een donkere ondergrond, zoals de voettekst. */
  tone?: 'default' | 'inverted';
  /** Alleen in de kop: die staat boven de vouw, dus het logo laadt meteen (§12). */
  eager?: boolean;
  /**
   * De bedrijfsgegevens zijn nog onderweg. Dan is nog niet bekend óf er een
   * logo is, dus wordt alleen de plek vastgehouden: geen standaardteken dat
   * even later door het echte logo vervangen wordt.
   */
  pending?: boolean;
}

/**
 * Het logo naast de bedrijfsnaam in de kop en de voettekst.
 *
 * De klant uploadt het zelf via Bedrijfsgegevens; zolang dat niet gebeurd is,
 * staat hier het standaardbeeldmerk. De alt-tekst is leeg: de bedrijfsnaam
 * staat er altijd als tekst naast, en een schermlezer die het logo ook
 * voorleest herhaalt zichzelf (CLAUDE.md §14).
 *
 * Op de donkere voettekst staat een geüpload logo op een licht vlak. Een logo
 * met donkere letters op een doorzichtige achtergrond zou daar anders
 * onzichtbaar worden — en welke kleuren erin zitten weten we niet.
 */
export function BrandLogo({
  logo,
  tone = 'default',
  eager = false,
  pending = false,
}: BrandLogoProps) {
  if (pending) {
    return <span className={styles.pending} aria-hidden="true" />;
  }

  if (logo === undefined || logo === null || logo === '') {
    return <BrandMark tone={tone} />;
  }

  const image = (
    <img
      className={styles.logo}
      src={logo}
      alt=""
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  );

  return tone === 'inverted' ? <span className={styles.tile}>{image}</span> : image;
}
