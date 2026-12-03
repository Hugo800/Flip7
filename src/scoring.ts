// Punkteregeln von Flip 7 (eine Runde, ein Spieler).
//
// 1. Zahlenkarten (0–12) addieren. Jede Zahl darf nur einmal liegen – eine doppelte Zahl ist ein „Bust“.
// 2. x2 verdoppelt nur die Summe der Zahlenkarten.
// 3. Bonuskarten +2 … +10 kommen danach dazu.
// 4. Wer 7 verschiedene Zahlenkarten hat („Flip 7“), bekommt 15 Extrapunkte.
// 5. Bust: 0 Punkte für die Runde.

export const NUMBERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export const MODIFIERS = [2, 4, 6, 8, 10] as const;
export const FLIP7_COUNT = 7;
export const FLIP7_BONUS = 15;
export const TARGET_SCORE = 200;

export type Hand = {
  numbers: number[];
  modifiers: number[];
  double: boolean;
  bust: boolean;
  /** Direkt eingetippte Punktzahl. Hat Vorrang vor den Karten. */
  manual: number | null;
};

export const emptyHand = (): Hand => ({ numbers: [], modifiers: [], double: false, bust: false, manual: null });

export const isFlip7 = (hand: Hand): boolean =>
  !hand.bust && hand.manual === null && new Set(hand.numbers).size >= FLIP7_COUNT;

export function scoreHand(hand: Hand): number {
  if (hand.bust) return 0;
  if (hand.manual !== null) return hand.manual;
  const numbers = [...new Set(hand.numbers)].reduce((a, b) => a + b, 0);
  const modifiers = hand.modifiers.reduce((a, b) => a + b, 0);
  return numbers * (hand.double ? 2 : 1) + modifiers + (isFlip7(hand) ? FLIP7_BONUS : 0);
}

export const toggle = (list: number[], value: number): number[] =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value].sort((a, b) => a - b);
