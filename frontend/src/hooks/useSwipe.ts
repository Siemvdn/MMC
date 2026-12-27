import { useRef, type TouchEvent } from 'react';

/** Zo ver moet een vinger schuiven voordat het telt als vegen, en niet als tikken. */
const SWIPE_THRESHOLD_PX = 40;

/** 1 is naar de volgende (naar links vegen), -1 naar de vorige. */
export type SwipeDirection = 1 | -1;

/**
 * Vegen met een vinger, voor een reeks foto's op de telefoon.
 *
 * Alleen horizontaal: wie verticaal veegt, wil de pagina scrollen, en dat
 * blijft gewoon werken omdat hier niets wordt tegengehouden.
 *
 * @returns De handlers om op het element te zetten waarop geveegd wordt.
 */
export function useSwipe(onSwipe: (direction: SwipeDirection) => void) {
  const startX = useRef<number | null>(null);

  return {
    onTouchStart(event: TouchEvent<HTMLElement>): void {
      startX.current = event.touches[0]?.clientX ?? null;
    },
    onTouchEnd(event: TouchEvent<HTMLElement>): void {
      const start = startX.current;
      const end = event.changedTouches[0]?.clientX;
      startX.current = null;

      if (start === null || end === undefined) {
        return;
      }

      const distance = end - start;

      if (Math.abs(distance) >= SWIPE_THRESHOLD_PX) {
        onSwipe(distance < 0 ? 1 : -1);
      }
    },
  };
}
