import { useEffect, useId, useRef, type MouseEvent } from 'react';

import { Carousel } from '../ui/Carousel';
import { TextBlock } from '../ui/TextBlock';
import type { Project } from '../../types/content';
import { projectPhotos } from '../../utils/projectDetails';
import styles from './ProjectDialog.module.css';

export interface ProjectDialogProps {
  /** Het project dat open staat; `null` betekent dat het venster dicht is. */
  project: Project | null;
  onClose: () => void;
}

/**
 * Het venster dat opent als je op een project klikt: alle foto's om doorheen
 * te bladeren, en daaronder het verhaal.
 *
 * Een echt `<dialog>`-element. De browser regelt dan zelf wat een venster
 * toegankelijk maakt: de rest van de pagina is onbereikbaar zolang het open
 * staat, Esc sluit het, en daarna staat de focus weer op de kaart waarop
 * geklikt werd (CLAUDE.md §14).
 */
export function ProjectDialog({ project, onClose }: ProjectDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog === null || project === null) {
      return;
    }

    // Browsers van vóór 2022 kennen showModal niet; daar opent het venster
    // gewoon, zonder de rest van de pagina af te schermen.
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }

    return () => {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    };
  }, [project]);

  /** Een klik op de donkere rand rond het venster sluit het ook. */
  function handleClick(event: MouseEvent<HTMLDialogElement>): void {
    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={handleClick}
    >
      {project !== null && (
        <div className={styles.content}>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Sluiten">
            ×
          </button>

          <Carousel images={projectPhotos(project)} variant="gallery" />

          <div className={styles.body}>
            {project.category !== '' && <span className={styles.chip}>{project.category}</span>}
            <h2 id={titleId} className={styles.title}>
              {project.title}
            </h2>
            {project.maker !== '' && <p className={styles.maker}>door {project.maker}</p>}
            <TextBlock text={storyOf(project)} className={styles.story} />
          </div>
        </div>
      )}
    </dialog>
  );
}

/**
 * Het verhaal, of anders de korte samenvatting van de kaart. Een project met
 * alleen extra foto's heeft dan toch een paar woorden onder de foto's.
 */
function storyOf(project: Project): string {
  const story = project.story ?? '';

  return story.trim() !== '' ? story : project.description;
}
