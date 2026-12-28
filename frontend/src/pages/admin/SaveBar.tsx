import { Button } from '../../components/ui/Button';
import styles from './SaveBar.module.css';

export interface SaveBarProps {
  busy: boolean;
  /** Of er iets gewijzigd is dat nog niet op de website staat. */
  hasUnsavedChanges: boolean;
  /** Hoe laat er voor het laatst is opgeslagen, of `null` als dat nog niet gebeurd is. */
  savedAt: string | null;
  onSave: () => void;
}

/**
 * De balk met de knop Opslaan, die onderin beeld blijft staan.
 *
 * Een pagina met tien projecten is vele schermen lang; zonder deze balk moest
 * je na elke wijziging helemaal naar beneden. De knop is altijd te gebruiken,
 * ook als er niets gewijzigd is: opslaan kan geen kwaad, en een grijze knop
 * roept alleen de vraag op waarom hij het niet doet.
 */
export function SaveBar({ busy, hasUnsavedChanges, savedAt, onSave }: SaveBarProps) {
  return (
    <div className={styles.bar}>
      <Button disabled={busy} onClick={onSave}>
        {busy ? 'Bezig…' : 'Opslaan'}
      </Button>

      <span className={styles.status}>
        {hasUnsavedChanges
          ? 'Nog niet opgeslagen wijzigingen'
          : savedAt !== null && `Opgeslagen om ${savedAt}`}
      </span>
    </div>
  );
}
