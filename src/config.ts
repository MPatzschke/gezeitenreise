export const GAME_HEIGHT = 540;

/**
 * Logische Breite: mindestens 16:9 (960), auf breiten Handys bis 2,2:1, damit der Bildschirm
 * ausgefuellt wird statt schwarze Raender zu zeigen. Wird einmal beim Start bestimmt.
 */
const aspect = typeof window === 'undefined' ? 16 / 9 : window.innerWidth / window.innerHeight;
export const GAME_WIDTH = Math.round(GAME_HEIGHT * Math.min(2.2, Math.max(16 / 9, aspect)));

/** Touch-Geraet (Handy, Tablet): Bildschirm kann Beruehrungen, Hauptzeiger ist grob. */
export const isTouchDevice =
  typeof navigator !== 'undefined' &&
  (navigator.maxTouchPoints > 0 ||
    (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches));
