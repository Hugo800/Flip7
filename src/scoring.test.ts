import { describe, expect, it } from 'vitest';
import { emptyHand, isFlip7, scoreHand, toggle, type Hand } from './scoring';
import { dealerIndex, newGame, ranking, result, totalScore, type Game } from './game';

const hand = (h: Partial<Hand>): Hand => ({ ...emptyHand(), ...h });

describe('scoreHand', () => {
  it('addiert Zahlenkarten', () => {
    expect(scoreHand(hand({ numbers: [3, 8, 12] }))).toBe(23);
  });
  it('x2 verdoppelt nur die Zahlenkarten, Boni kommen danach', () => {
    expect(scoreHand(hand({ numbers: [5, 7], double: true, modifiers: [4] }))).toBe(28);
  });
  it('Flip 7 gibt 15 Extrapunkte, die nicht verdoppelt werden', () => {
    const h = hand({ numbers: [0, 1, 2, 3, 4, 5, 6], double: true, modifiers: [10] });
    expect(isFlip7(h)).toBe(true);
    expect(scoreHand(h)).toBe(21 * 2 + 10 + 15);
  });
  it('sechs Zahlen sind noch kein Flip 7', () => {
    expect(scoreHand(hand({ numbers: [1, 2, 3, 4, 5, 6] }))).toBe(21);
  });
  it('Bust zählt 0, auch mit Karten', () => {
    expect(scoreHand(hand({ numbers: [12, 11], modifiers: [10], bust: true }))).toBe(0);
  });
  it('direkt eingetippte Zahl hat Vorrang', () => {
    expect(scoreHand(hand({ numbers: [12], manual: 40 }))).toBe(40);
    expect(isFlip7(hand({ numbers: [0, 1, 2, 3, 4, 5, 6], manual: 10 }))).toBe(false);
  });
  it('nur Boni ohne Zahlenkarten zählen', () => {
    expect(scoreHand(hand({ modifiers: [2, 8], double: true }))).toBe(10);
  });
  it('toggle setzt und entfernt sortiert', () => {
    expect(toggle([5, 1], 3)).toEqual([5, 1, 3].sort((a, b) => a - b));
    expect(toggle([1, 3, 5], 3)).toEqual([1, 5]);
  });
});

describe('Spiel', () => {
  const play = (game: Game, ...scores: number[][]): Game => ({
    ...game,
    rounds: scores.map((row) =>
      Object.fromEntries(game.players.map((p, i) => [p.id, hand({ manual: row[i] })])),
    ),
  });

  it('läuft, solange niemand 200 hat', () => {
    const g = play(newGame(['A', 'B']), [100, 50], [99, 120]);
    expect(totalScore(g, g.players[0].id)).toBe(199);
    expect(result(g).state).toBe('running');
  });
  it('höchste Punktzahl gewinnt, nicht der erste über 200', () => {
    const g = play(newGame(['A', 'B']), [150, 150], [55, 70]);
    const r = result(g);
    expect(r.state === 'won' && r.winners[0].name).toBe('B');
  });
  it('Gleichstand an der Spitze heißt weiterspielen', () => {
    const g = play(newGame(['A', 'B', 'C']), [200, 200, 10]);
    const r = result(g);
    expect(r.state).toBe('tie');
  });
  it('Rangliste vergibt gleiche Plätze bei gleichen Punkten', () => {
    const g = play(newGame(['A', 'B', 'C']), [10, 30, 10]);
    expect(ranking(g).map((r) => [r.player.name, r.place])).toEqual([['B', 1], ['A', 2], ['C', 2]]);
  });
  it('Geber wechselt reihum', () => {
    const g = newGame(['A', 'B', 'C']);
    expect(dealerIndex(play(g, [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]))).toBe(1);
  });
});
