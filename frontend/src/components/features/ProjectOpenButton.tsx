import type { Project } from '../../types/content';
import { hasProjectDetails } from '../../utils/projectDetails';
import styles from './Collections.module.css';

export interface ProjectOpenButtonProps {
  project: Project;
  /** Zonder deze functie (of zonder iets extra's om te tonen) verschijnt er geen knop. */
  onOpen?: (project: Project) => void;
}

/**
 * "Bekijk project" onder een projectkaart.
 *
 * De knop strekt zich onzichtbaar uit over de hele kaart, zodat een klik op
 * de foto of de titel ook werkt. Het blijft één knop: een schermlezer of
 * toetsenbord komt hem één keer tegen, en niet een hele kaart vol links.
 */
export function ProjectOpenButton({ project, onOpen }: ProjectOpenButtonProps) {
  if (onOpen === undefined || !hasProjectDetails(project)) {
    return null;
  }

  return (
    <button
      type="button"
      className={styles.openButton}
      onClick={() => {
        onOpen(project);
      }}
      // Begint met de zichtbare tekst, zodat wie de knop met spraak bedient
      // hem kan noemen zoals hij hem ziet (WCAG 2.5.3).
      aria-label={`Bekijk project: ${project.title}`}
    >
      Bekijk project <span aria-hidden="true">→</span>
    </button>
  );
}
