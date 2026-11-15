import type { ReactNode } from 'react';

import styles from './VisuallyHidden.module.css';

/**
 * Tekst die alleen een schermlezer voorleest.
 *
 * Voor wat op het scherm al duidelijk is door de plek of een icoon, maar
 * zonder die context betekenisloos zou zijn, zoals een laadweergave zonder
 * woorden of een link die "Bekijk website" heet (CLAUDE.md §14).
 */
export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className={styles.hidden}>{children}</span>;
}
