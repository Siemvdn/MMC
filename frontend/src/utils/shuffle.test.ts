import { describe, expect, it } from 'vitest';

import { shuffledBySeed } from './shuffle';

const ITEMS = ['Een', 'Twee', 'Drie', 'Vier', 'Vijf'];

describe('shuffledBySeed', () => {
  it('houdt dezelfde items, alleen in een andere volgorde', () => {
    const result = shuffledBySeed(ITEMS, 12345);

    expect([...result].sort()).toEqual([...ITEMS].sort());
    expect(ITEMS).toEqual(['Een', 'Twee', 'Drie', 'Vier', 'Vijf']);
  });

  it('geeft bij dezelfde seed steeds dezelfde volgorde', () => {
    expect(shuffledBySeed(ITEMS, 42)).toEqual(shuffledBySeed(ITEMS, 42));
  });

  it('laat de bestaande volgorde staan als er een item bijkomt', () => {
    const before = shuffledBySeed(ITEMS, 7);
    const after = shuffledBySeed([...ITEMS, 'Zes'], 7);

    expect(after.filter((item) => item !== 'Zes')).toEqual(before);
  });

  it('zet elk item ongeveer even vaak bovenaan', () => {
    const runs = 10_000;
    const firstCounts = new Map<string, number>();

    for (let seed = 0; seed < runs; seed += 1) {
      const first = shuffledBySeed(ITEMS, seed)[0] ?? '';
      firstCounts.set(first, (firstCounts.get(first) ?? 0) + 1);
    }

    // Eerlijk is 20% per item; ruim daaromheen mag, scheef niet.
    for (const item of ITEMS) {
      const share = (firstCounts.get(item) ?? 0) / runs;
      expect(share).toBeGreaterThan(0.17);
      expect(share).toBeLessThan(0.23);
    }
  });

  it('kan met een lege lijst overweg', () => {
    expect(shuffledBySeed([], 1)).toEqual([]);
  });
});
