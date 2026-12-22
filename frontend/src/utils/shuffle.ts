/**
 * Een willekeurige volgorde die vastligt zolang het getal (`seed`) gelijk
 * blijft.
 *
 * Elk item krijgt een rangnummer uit zijn plek in de lijst en de seed, en de
 * lijst wordt daarop gesorteerd. Dat is bewust geen gewone schudfunctie: in
 * het voorbeeldvenster van het beheer komt de content bij elke toetsaanslag
 * opnieuw binnen, en dan zouden de kaarten bij elke letter van plek wisselen.
 * Met een vaste seed blijft de volgorde staan, en krijgt een nieuw lid of
 * project gewoon een eigen plek ertussen.
 */

/** Spreidt opeenvolgende plekken over het hele 32-bitsbereik. */
const INDEX_STEP = 0x9e3779b9;

/** Grootste waarde van een 32-bits seed, plus één. */
const SEED_RANGE = 2 ** 32;

/**
 * Husselt de bits van een 32-bits getal grondig door elkaar.
 *
 * Twee getallen die maar één verschillen, krijgen zo een totaal ander
 * rangnummer: anders zouden opeenvolgende seeds bijna dezelfde volgorde geven.
 */
function mix(value: number): number {
  let x = value >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return x >>> 0;
}

/** Een nieuwe seed: één per bezoek aan de pagina. */
export function randomSeed(): number {
  return Math.floor(Math.random() * SEED_RANGE);
}

/**
 * Dezelfde items in een volgorde die alleen van `seed` afhangt.
 *
 * Pure functie: de lijst zelf wordt niet aangepast.
 */
export function shuffledBySeed<T>(items: readonly T[], seed: number): T[] {
  return items
    .map((item, index) => ({ item, rank: mix(seed + Math.imul(index, INDEX_STEP)) }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ item }) => item);
}
