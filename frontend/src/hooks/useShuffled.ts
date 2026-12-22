import { useMemo, useState } from 'react';

import { randomSeed, shuffledBySeed } from '../utils/shuffle';

/**
 * De items in een willekeurige volgorde, elke keer dat de pagina opent een
 * andere.
 *
 * Zo staat er bij elk bezoek een ander lid of project bovenaan, en heeft
 * iedereen evenveel kans om als eerste gezien te worden. Binnen één bezoek
 * ligt de volgorde vast, ook als de items veranderen (het voorbeeldvenster
 * van het beheer): zie `shuffledBySeed`.
 */
export function useShuffled<T>(items: readonly T[]): T[] {
  const [seed] = useState(randomSeed);

  return useMemo(() => shuffledBySeed(items, seed), [items, seed]);
}
