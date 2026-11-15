import { useId } from 'react';

import { Field } from '../../components/ui/Field';
import type { AdminContent, AdminSiteContent } from '../../types/adminContent';
import { ImageField } from './ImageField';
import styles from './EditorPage.module.css';

export interface SiteFieldsProps {
  content: AdminSiteContent;
  csrfToken: string;
  onChange: (content: AdminContent) => void;
}

/**
 * De gegevens die op élke pagina terugkomen: logo, bedrijfsnaam en
 * contactgegevens.
 *
 * Die laatste moeten letterlijk gelijk zijn aan het Google Business Profile
 * (§12); dat staat er als waarschuwing bij, want een afwijking hier is niet
 * zichtbaar maar wel schadelijk voor de vindbaarheid.
 */
export function SiteFields({ content, csrfToken, onChange }: SiteFieldsProps) {
  const fieldId = useId();

  function updateContact(field: 'phone' | 'email' | 'area', value: string): void {
    onChange({ ...content, contact: { ...content.contact, [field]: value } });
  }

  return (
    <section className={styles.section}>
      <p className={`${styles.notice} ${styles.noticeTodo}`}>
        Deze gegevens staan bovenaan en onderaan elke pagina. Houd naam en contactgegevens precies
        gelijk aan wat er in uw Google-bedrijfsprofiel staat — verschillen daartussen maken uw
        bedrijf slechter vindbaar.
      </p>

      <fieldset className={styles.fieldGroup}>
        <legend className={styles.fieldLabel}>Logo</legend>
        <p className={styles.fieldHint}>
          Staat links naast de bedrijfsnaam, bovenaan en onderaan elke pagina. Zonder logo staat
          daar het standaardteken. Gebruik bij voorkeur een PNG met een doorzichtige achtergrond.
        </p>
        <ImageField
          image={content.logo ?? null}
          imageAlt=""
          csrfToken={csrfToken}
          withDescription={false}
          onChange={(logo) => {
            onChange({ ...content, logo });
          }}
        />
      </fieldset>

      <Field
        id={`${fieldId}-naam`}
        label="Bedrijfsnaam"
        value={content.businessName}
        onChange={(businessName) => {
          onChange({ ...content, businessName });
        }}
      />
      <Field
        id={`${fieldId}-telefoon`}
        label="Telefoonnummer"
        value={content.contact.phone}
        onChange={(value) => {
          updateContact('phone', value);
        }}
      />
      <Field
        id={`${fieldId}-email`}
        label="E-mailadres"
        type="email"
        value={content.contact.email}
        onChange={(value) => {
          updateContact('email', value);
        }}
      />
      <Field
        id={`${fieldId}-werkgebied`}
        label="Werkgebied"
        value={content.contact.area}
        onChange={(value) => {
          updateContact('area', value);
        }}
      />
    </section>
  );
}
