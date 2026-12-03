import { scoreHand, TARGET_SCORE, type Hand } from './scoring';

export type Player = { id: string; name: string };
/** Eine Runde: Hand je Spieler-ID. */
export type Round = Record<string, Hand>;

export type Game = {
  players: Player[];
  rounds: Round[];
  target: number;
};

export const newGame = (names: string[], target = TARGET_SCORE): Game => ({
  players: names.map((name, i) => ({ id: `p${i}-${Date.now().toString(36)}`, name })),
  rounds: [],
  target,
});

export const roundScore = (round: Round, playerId: string): number =>
  round[playerId] ? scoreHand(round[playerId]) : 0;

export const totalScore = (game: Game, playerId: string, upTo = game.rounds.length): number =>
  game.rounds.slice(0, upTo).reduce((sum, r) => sum + roundScore(r, playerId), 0);

/** Geber der nächsten Runde: reihum, beginnend beim ersten Spieler. */
export const dealerIndex = (game: Game): number =>
  game.players.length ? game.rounds.length % game.players.length : 0;

export type Result =
  | { state: 'running' }
  | { state: 'won'; winners: Player[] }
  | { state: 'tie'; leaders: Player[] };

/**
 * Das Spiel endet am Ende der Runde, in der jemand das Ziel erreicht.
 * Es gewinnt die höchste Punktzahl. Bei Gleichstand an der Spitze wird weitergespielt.
 */
export function result(game: Game): Result {
  if (!game.rounds.length) return { state: 'running' };
  const totals = game.players.map((p) => ({ p, t: totalScore(game, p.id) }));
  if (!totals.some((x) => x.t >= game.target)) return { state: 'running' };
  const best = Math.max(...totals.map((x) => x.t));
  const leaders = totals.filter((x) => x.t === best).map((x) => x.p);
  return leaders.length === 1 ? { state: 'won', winners: leaders } : { state: 'tie', leaders };
}

/** Spieler nach Punkten sortiert, mit Platz (gleiche Punkte = gleicher Platz). */
export function ranking(game: Game): { player: Player; total: number; place: number }[] {
  const rows = game.players
    .map((player) => ({ player, total: totalScore(game, player.id) }))
    .sort((a, b) => b.total - a.total);
  return rows.map((r) => ({ ...r, place: rows.findIndex((x) => x.total === r.total) + 1 }));
}
