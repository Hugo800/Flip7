import { useEffect, useState } from 'react';
import {
  emptyHand, FLIP7_COUNT, isFlip7, MODIFIERS, NUMBERS, scoreHand, TARGET_SCORE, toggle, type Hand,
} from './scoring';
import { dealerIndex, newGame, ranking, result, roundScore, totalScore, type Game, type Round } from './game';

const STORE_GAME = 'flip7.game.v1';
const STORE_NAMES = 'flip7.names.v1';

function load<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function save(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* privater Modus: dann eben ohne Speichern */
  }
}

export default function App() {
  const [game, setGame] = useState<Game | null>(() => load<Game>(STORE_GAME));
  // Index der Runde, die gerade bearbeitet wird (= rounds.length für eine neue Runde).
  const [editing, setEditing] = useState<number | null>(null);

  useEffect(() => save(STORE_GAME, game), [game]);

  if (!game) {
    return (
      <Setup
        onStart={(names, target) => {
          save(STORE_NAMES, names);
          setGame(newGame(names, target));
        }}
      />
    );
  }

  if (editing !== null) {
    return (
      <RoundEntry
        game={game}
        index={editing}
        onCancel={() => setEditing(null)}
        onSave={(round) => {
          const rounds = [...game.rounds];
          rounds[editing] = round;
          setGame({ ...game, rounds });
          setEditing(null);
        }}
      />
    );
  }

  return (
    <Board
      game={game}
      onNewRound={() => setEditing(game.rounds.length)}
      onEditRound={setEditing}
      onRematch={() => setGame({ ...game, rounds: [] })}
      onNewGame={() => setGame(null)}
    />
  );
}

/* ---------- Kopf ---------- */

function Title({ small }: { small?: boolean }) {
  return (
    <header className={small ? 'title title--small' : 'title'}>
      <div className="fan" aria-hidden>
        <span /><span /><span /><span /><span />
      </div>
      <h1>
        Flip<span>7</span>
      </h1>
      {!small && <p className="ribbon">Punkte zählen</p>}
    </header>
  );
}

/* ---------- Spieler eintragen ---------- */

function Setup({ onStart }: { onStart: (names: string[], target: number) => void }) {
  const [names, setNames] = useState<string[]>(() => load<string[]>(STORE_NAMES) ?? ['', '', '']);
  const [target, setTarget] = useState(TARGET_SCORE);
  const clean = names.map((n) => n.trim());
  const filled = clean.filter(Boolean);
  const dupes = new Set(filled).size !== filled.length;
  const ok = filled.length >= 2 && !dupes && target > 0;

  return (
    <main className="page">
      <Title />
      <section className="panel">
        <h2>Wer spielt mit?</h2>
        <ol className="names">
          {names.map((n, i) => (
            <li key={i}>
              <input
                value={n}
                placeholder={`Spieler ${i + 1}`}
                maxLength={16}
                enterKeyHint="next"
                onChange={(e) => setNames(names.map((x, j) => (j === i ? e.target.value : x)))}
              />
              {names.length > 2 && (
                <button
                  className="icon-btn"
                  aria-label={`${n || `Spieler ${i + 1}`} entfernen`}
                  onClick={() => setNames(names.filter((_, j) => j !== i))}
                >
                  ×
                </button>
              )}
            </li>
          ))}
        </ol>
        {names.length < 18 && (
          <button className="btn btn--ghost" onClick={() => setNames([...names, ''])}>
            + Spieler
          </button>
        )}
        {dupes && <p className="hint hint--warn">Jeder Name nur einmal.</p>}
        <label className="target">
          Ziel
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={target}
            onChange={(e) => setTarget(Number(e.target.value))}
          />
          Punkte
        </label>
      </section>
      <button className="btn btn--big" disabled={!ok} onClick={() => onStart(filled, target)}>
        Los geht’s
      </button>
    </main>
  );
}

/* ---------- Spielstand ---------- */

function Board({
  game, onNewRound, onEditRound, onRematch, onNewGame,
}: {
  game: Game;
  onNewRound: () => void;
  onEditRound: (i: number) => void;
  onRematch: () => void;
  onNewGame: () => void;
}) {
  const rows = ranking(game);
  const res = result(game);
  const dealer = game.players[dealerIndex(game)];
  const last = game.rounds.at(-1);
  const [showRounds, setShowRounds] = useState(false);

  return (
    <main className="page">
      <Title small />

      {res.state === 'won' && (
        <section className="banner banner--win">
          <p className="banner__kicker">Gewonnen!</p>
          <p className="banner__name">{res.winners[0].name}</p>
          <p>mit {totalScore(game, res.winners[0].id)} Punkten nach {game.rounds.length} Runden</p>
        </section>
      )}
      {res.state === 'tie' && (
        <section className="banner">
          <p className="banner__kicker">Gleichstand!</p>
          <p>{res.leaders.map((p) => p.name).join(' und ')} liegen vorn. Noch eine Runde.</p>
        </section>
      )}

      <ul className="scores">
        {rows.map(({ player, total, place }) => {
          const delta = last ? roundScore(last, player.id) : null;
          const lastHand = last?.[player.id];
          return (
            <li key={player.id} className={place === 1 && total > 0 ? 'score score--lead' : 'score'}>
              <span className="score__place">{place}</span>
              <span className="score__name">
                {player.name}
                {res.state !== 'won' && player.id === dealer.id && <em className="tag">gibt</em>}
              </span>
              {delta !== null && (
                <span className={lastHand?.bust ? 'score__delta score__delta--bust' : 'score__delta'}>
                  {lastHand?.bust ? 'Bust' : `+${delta}`}
                  {lastHand && isFlip7(lastHand) && ' ★'}
                </span>
              )}
              <span className="score__total">{total}</span>
              <span className="score__bar" aria-hidden>
                <span style={{ width: `${Math.min(100, (total / game.target) * 100)}%` }} />
              </span>
            </li>
          );
        })}
      </ul>

      {res.state === 'won' ? (
        <div className="actions">
          <button className="btn btn--big" onClick={onRematch}>Nochmal spielen</button>
          <button className="btn btn--ghost" onClick={onNewGame}>Andere Spieler</button>
        </div>
      ) : (
        <button className="btn btn--big" onClick={onNewRound}>
          Runde {game.rounds.length + 1} werten
        </button>
      )}

      {game.rounds.length > 0 && (
        <section className="panel">
          <button className="disclosure" aria-expanded={showRounds} onClick={() => setShowRounds(!showRounds)}>
            Alle Runden ({game.rounds.length}) <span aria-hidden>{showRounds ? '▴' : '▾'}</span>
          </button>
          {showRounds && <RoundTable game={game} onEditRound={onEditRound} />}
        </section>
      )}

      <footer className="foot">
        Ziel: {game.target} Punkte ·{' '}
        <button
          className="link"
          onClick={() => {
            if (game.rounds.length === 0 || confirm('Partie beenden? Der Spielstand geht verloren.')) onNewGame();
          }}
        >
          Neue Partie
        </button>
      </footer>
    </main>
  );
}

function RoundTable({ game, onEditRound }: { game: Game; onEditRound: (i: number) => void }) {
  return (
    <div className="table-wrap">
      <table className="rounds">
        <thead>
          <tr>
            <th>#</th>
            {game.players.map((p) => <th key={p.id}>{p.name}</th>)}
          </tr>
        </thead>
        <tbody>
          {game.rounds.map((r, i) => (
            <tr key={i} onClick={() => onEditRound(i)} title="Runde bearbeiten">
              <td>{i + 1}</td>
              {game.players.map((p) => (
                <td key={p.id} className={r[p.id]?.bust ? 'bust' : undefined}>
                  {r[p.id]?.bust ? '✕' : roundScore(r, p.id)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>Σ</td>
            {game.players.map((p) => <td key={p.id}>{totalScore(game, p.id)}</td>)}
          </tr>
        </tfoot>
      </table>
      <p className="hint">Zum Korrigieren auf eine Runde tippen.</p>
    </div>
  );
}

/* ---------- Runde werten ---------- */

const NUMBER_WORDS = ['Null', 'Eins', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn', 'Elf', 'Zwölf'];

function RoundEntry({
  game, index, onCancel, onSave,
}: {
  game: Game;
  index: number;
  onCancel: () => void;
  onSave: (round: Round) => void;
}) {
  const [round, setRound] = useState<Round>(() =>
    Object.fromEntries(game.players.map((p) => [p.id, game.rounds[index]?.[p.id] ?? emptyHand()])),
  );
  const [current, setCurrent] = useState(0);
  const player = game.players[current];
  const hand = round[player.id];
  const isLast = current === game.players.length - 1;
  // Funktional aktualisieren: Schnelles Tippen darf keine Karte verlieren.
  const update = (f: (h: Hand) => Partial<Hand>) =>
    setRound((r) => ({ ...r, [player.id]: { ...r[player.id], ...f(r[player.id]) } }));
  const set = (h: Partial<Hand>) => update(() => h);
  const before = totalScore(game, player.id, index);
  const flip7 = isFlip7(hand);
  const full = hand.numbers.length >= FLIP7_COUNT;
  const manual = hand.manual !== null;

  return (
    <main className="page page--entry">
      <div className="entry-head">
        <button className="link" onClick={onCancel}>← Zurück</button>
        <span>Runde {index + 1}</span>
      </div>

      <nav className="chips" aria-label="Spieler">
        {game.players.map((p, i) => (
          <button
            key={p.id}
            className={i === current ? 'chip chip--on' : 'chip'}
            aria-current={i === current}
            onClick={() => setCurrent(i)}
          >
            <span>{p.name}</span>
            <b>{round[p.id].bust ? '✕' : scoreHand(round[p.id])}</b>
          </button>
        ))}
      </nav>

      <section className={`hand${hand.bust ? ' hand--bust' : ''}${flip7 ? ' hand--flip7' : ''}`}>
        <div className="hand__top">
          <h2>{player.name}</h2>
          <div className="hand__score" aria-live="polite">
            <b>{hand.bust ? 'Bust' : scoreHand(hand)}</b>
            <span>{hand.bust ? '0 Punkte' : `→ ${before + scoreHand(hand)} gesamt`}</span>
          </div>
        </div>
        {flip7 && <p className="flip7-flag">Flip 7! +15</p>}

        <fieldset className="cards" disabled={hand.bust || manual}>
          <legend>Zahlenkarten</legend>
          {NUMBERS.map((n) => {
            const on = hand.numbers.includes(n);
            return (
              <button
                key={n}
                className={`card card--n${n}${on ? ' card--on' : ''}`}
                aria-pressed={on}
                aria-label={NUMBER_WORDS[n]}
                disabled={!on && full}
                onClick={() =>
                  update((h) =>
                    h.numbers.includes(n) || h.numbers.length < FLIP7_COUNT ? { numbers: toggle(h.numbers, n) } : {},
                  )
                }
              >
                <span className="card__num">{n}</span>
                <span className="card__word">{NUMBER_WORDS[n]}</span>
              </button>
            );
          })}
        </fieldset>

        <fieldset className="mods" disabled={hand.bust || manual}>
          <legend>Bonuskarten</legend>
          {MODIFIERS.map((m) => {
            const on = hand.modifiers.includes(m);
            return (
              <button
                key={m}
                className={on ? 'mod mod--on' : 'mod'}
                aria-pressed={on}
                onClick={() => update((h) => ({ modifiers: toggle(h.modifiers, m) }))}
              >
                +{m}
              </button>
            );
          })}
          <button
            className={hand.double ? 'mod mod--x2 mod--on' : 'mod mod--x2'}
            aria-pressed={hand.double}
            onClick={() => update((h) => ({ double: !h.double }))}
          >
            x2
          </button>
        </fieldset>

        <div className="hand__extra">
          <button
            className={hand.bust ? 'btn btn--bust btn--on' : 'btn btn--bust'}
            aria-pressed={hand.bust}
            onClick={() => update((h) => ({ bust: !h.bust }))}
          >
            Bust – doppelte Zahl
          </button>
          <label className={manual ? 'manual manual--on' : 'manual'}>
            Punkte direkt
            <input
              type="number"
              inputMode="numeric"
              min={0}
              placeholder="–"
              disabled={hand.bust}
              value={hand.manual ?? ''}
              onChange={(e) => set({ manual: e.target.value === '' ? null : Math.max(0, Math.round(Number(e.target.value))) })}
            />
          </label>
          <button
            className="link"
            onClick={() => set(emptyHand())}
            disabled={!hand.bust && !manual && !hand.numbers.length && !hand.modifiers.length && !hand.double}
          >
            Leeren
          </button>
        </div>
      </section>

      <div className="entry-foot">
        <button className="btn btn--ghost" disabled={current === 0} onClick={() => setCurrent(current - 1)}>
          ← {current > 0 ? game.players[current - 1].name : ''}
        </button>
        {isLast ? (
          <button className="btn btn--big" onClick={() => onSave(round)}>Runde speichern</button>
        ) : (
          <button className="btn btn--big" onClick={() => setCurrent(current + 1)}>
            {game.players[current + 1].name} →
          </button>
        )}
      </div>
      {!isLast && (
        <button className="link link--center" onClick={() => onSave(round)}>Runde jetzt speichern</button>
      )}
    </main>
  );
}
