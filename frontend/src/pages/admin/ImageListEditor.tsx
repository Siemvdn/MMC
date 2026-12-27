import { useRef } from 'react';

import { Field } from '../../components/ui/Field';
import { useImageUpload } from '../../hooks/useImageUpload';
import type { GalleryImage } from '../../types/content';
import { moveItem } from './sectionTools';
import styles from './EditorPage.module.css';

export interface ImageListEditorProps {
  images: GalleryImage[];
  fieldId: string;
  csrfToken: string;
  /** Gelijk aan de grens in de backend (FieldValidator::MAX_IMAGES). */
  max: number;
  onChange: (images: GalleryImage[]) => void;
}

/**
 * Een reeks foto's, elk met een verplichte beschrijving: de carrousel van een
 * citaatblok en de extra foto's van een project.
 *
 * Anders dan bij ImageField komt een foto hier pas in de lijst te staan zodra
 * de upload is geslaagd. Een lege plek zou geen geldige waarde voor `image`
 * zijn: dat mag hier, anders dan bij een los afbeeldingsveld, nooit `null`
 * zijn. Een ontbrekende foto laat je gewoon weg uit de lijst.
 */
export function ImageListEditor({
  images,
  fieldId,
  csrfToken,
  max,
  onChange,
}: ImageListEditorProps) {
  const { busy, upload } = useImageUpload(csrfToken);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleAdd(file: File): Promise<void> {
    const path = await upload(file);

    if (path !== null) {
      onChange([...images, { image: path, imageAlt: '' }]);
    }

    if (inputRef.current !== null) {
      inputRef.current.value = '';
    }
  }

  function updateAlt(index: number, imageAlt: string): void {
    onChange(
      images.map((entry, position) => (position === index ? { ...entry, imageAlt } : entry)),
    );
  }

  return (
    <div>
      <ul className={styles.items}>
        {images.map((entry, index) => (
          // De index als sleutel mag hier: foto's hebben geen eigen
          // identiteit buiten hun plek in de lijst.
          <li key={`${fieldId}-foto-${String(index)}`} className={styles.item}>
            <div className={styles.itemHeader}>
              <span>Foto {index + 1}</span>
              <div className={styles.sectionTools}>
                <button
                  type="button"
                  className={styles.toolButton}
                  onClick={() => {
                    onChange(moveItem(images, index, -1));
                  }}
                  disabled={index === 0}
                  aria-label={`Foto ${String(index + 1)} naar voren`}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={styles.toolButton}
                  onClick={() => {
                    onChange(moveItem(images, index, 1));
                  }}
                  disabled={index === images.length - 1}
                  aria-label={`Foto ${String(index + 1)} naar achteren`}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={styles.toolButton}
                  onClick={() => {
                    onChange(images.filter((_entry, position) => position !== index));
                  }}
                  aria-label={`Foto ${String(index + 1)} verwijderen`}
                >
                  Verwijderen
                </button>
              </div>
            </div>

            <div className={styles.imagePreview}>
              {/* Leeg alt: dit is een voorbeeldweergave binnen het beheer, de
                  echte beschrijving staat in het veld eronder. */}
              <img src={entry.image} alt="" className={styles.thumbnail} />
              <span className={styles.imagePath}>{entry.image}</span>
            </div>

            <Field
              id={`${fieldId}-foto-${String(index)}-alt`}
              label="Beschrijving van de foto (verplicht)"
              value={entry.imageAlt}
              onChange={(imageAlt) => {
                updateAlt(index, imageAlt);
              }}
              error={
                entry.imageAlt.trim() === ''
                  ? 'Beschrijf kort wat er op de foto staat. Zonder beschrijving kan de pagina niet opgeslagen worden.'
                  : undefined
              }
            />
          </li>
        ))}
      </ul>

      {images.length < max && (
        <>
          <label className={styles.fileButton} htmlFor={`${fieldId}-nieuwe-foto`}>
            {busy ? 'Bezig met verkleinen…' : 'Foto toevoegen'}
          </label>
          <input
            ref={inputRef}
            id={`${fieldId}-nieuwe-foto`}
            className={styles.fileInput}
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={(event) => {
              const chosen = event.target.files?.[0];

              if (chosen !== undefined) {
                void handleAdd(chosen);
              }
            }}
          />
        </>
      )}
    </div>
  );
}
