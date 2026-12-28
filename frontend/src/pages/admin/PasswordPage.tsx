import { useId, useState, type FormEvent } from 'react';

import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/Field';
import { useToast } from '../../hooks/useToast';
import { changePassword, type AdminSession } from '../../services/adminApi';
import { ApiError } from '../../services/apiClient';
import styles from './PasswordPage.module.css';

/** Gelijk aan PasswordValidator::MIN_LENGTH in de backend, die het echt afdwingt. */
const MIN_LENGTH = 12;

const GENERIC_ERROR = 'Het wachtwoord wijzigen is niet gelukt. Probeer het opnieuw.';

export interface PasswordPageProps {
  username: string;
  csrfToken: string;
  /** De sessie is na het wijzigen vernieuwd, met een nieuw CSRF-token. */
  onChanged: (session: AdminSession) => void;
}

/**
 * Het beheerwachtwoord wijzigen (CLAUDE.md §11).
 *
 * Het huidige wachtwoord hoort erbij, ook al ben je ingelogd: anders kan
 * iedereen die langs een openstaand scherm loopt de beheerder buitensluiten.
 */
export function PasswordPage({ username, csrfToken, onChanged }: PasswordPageProps) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeated, setRepeated] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const { showError, showSuccess } = useToast();
  const fieldId = useId();

  const type = visible ? 'text' : 'password';
  // Pas melden als er iets staat; een leeg formulier hoort niet vol fouten te staan.
  const tooShort = next !== '' && next.length < MIN_LENGTH;
  const differs = repeated !== '' && repeated !== next;

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (current === '' || next === '' || repeated === '') {
      showError('Vul alle drie de vakken in.');

      return;
    }

    if (tooShort || differs) {
      showError('Kijk nog even naar de rode melding bij het vak.');

      return;
    }

    setBusy(true);

    try {
      const session = await changePassword(current, next, csrfToken);

      setCurrent('');
      setNext('');
      setRepeated('');
      showSuccess('Uw wachtwoord is gewijzigd.');
      onChanged(session);
    } catch (cause: unknown) {
      if (cause instanceof ApiError) {
        const details = cause.details?.errors;

        showError(cause.message, Array.isArray(details) ? details.map(String) : undefined);
      } else {
        showError(GENERIC_ERROR);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Wachtwoord wijzigen</h1>

      {!window.isSecureContext && (
        <p className={styles.warning}>
          <strong>Deze verbinding is niet beveiligd.</strong> Het adres begint niet met https://, en
          dan kan iemand op hetzelfde netwerk meelezen. Kies hier alleen een tijdelijk wachtwoord,
          en wijzig het opnieuw zodra de website op het echte adres staat.
        </p>
      )}

      <form
        className={styles.card}
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        noValidate
      >
        {/* Onzichtbaar, maar zo weet de wachtwoordbeheerder van de browser bij
            welke gebruiker het nieuwe wachtwoord hoort. */}
        <input type="text" value={username} autoComplete="username" readOnly hidden />

        <Field
          id={`${fieldId}-huidig`}
          label="Huidig wachtwoord"
          type={type}
          value={current}
          onChange={setCurrent}
          autoComplete="current-password"
          required
        />
        <Field
          id={`${fieldId}-nieuw`}
          label={`Nieuw wachtwoord (minstens ${String(MIN_LENGTH)} tekens)`}
          type={type}
          value={next}
          onChange={setNext}
          autoComplete="new-password"
          required
          error={tooShort ? `Nog te kort: minstens ${String(MIN_LENGTH)} tekens.` : undefined}
        />
        <Field
          id={`${fieldId}-herhaald`}
          label="Nieuw wachtwoord nog een keer"
          type={type}
          value={repeated}
          onChange={setRepeated}
          autoComplete="new-password"
          required
          error={differs ? 'Dit is niet hetzelfde als het nieuwe wachtwoord hierboven.' : undefined}
        />

        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={visible}
            onChange={(event) => {
              setVisible(event.target.checked);
            }}
          />
          Laat zien wat ik typ
        </label>

        <div>
          <Button type="submit" disabled={busy}>
            {busy ? 'Bezig…' : 'Wachtwoord wijzigen'}
          </Button>
        </div>
      </form>

      <div className={styles.notes}>
        <p>
          Een zin van een paar woorden is makkelijker te onthouden dan losse tekens, en sterker.
          Gebruik geen wachtwoord dat u ook ergens anders heeft.
        </p>
        <p>
          Na het wijzigen blijft u hier ingelogd. Op elk ander apparaat moet u opnieuw inloggen, met
          het nieuwe wachtwoord.
        </p>
        <p>
          Bewaar het goed. Bent u het kwijt, dan kan alleen de beheerder van de server het opnieuw
          instellen.
        </p>
      </div>
    </div>
  );
}
