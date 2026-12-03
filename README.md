# Flip 7 – Punkte zählen

Web-App zum Punktezählen für das Kartenspiel *Flip 7*. Live: https://flip7.hugobarthelmess.de

- Ein Gerät zählt für alle Spieler. Der Spielstand bleibt im Browser (localStorage) und übersteht Neuladen.
- Pro Runde die Karten jedes Spielers antippen: Zahlenkarten 0–12, Bonuskarten +2 bis +10 und x2.
  Die App rechnet: Zahlen addieren, x2 verdoppelt nur die Zahlen, Boni dazu, 7 verschiedene Zahlen = Flip 7 (+15).
  „Bust“ zählt 0. Statt Karten kann man auch die Punktzahl direkt eintippen.
- Das Spiel endet nach der Runde, in der jemand 200 Punkte erreicht. Es gewinnt die höchste Punktzahl,
  bei Gleichstand an der Spitze geht es weiter.
- Installierbar als Homescreen-App (PWA), läuft danach auch offline.

Der Look ist an die Spielschachtel angelehnt, aber eine eigene Umsetzung ohne Originalgrafiken.
Flip 7 ist ein Spiel von Eric Olsen (The Op Games), auf Deutsch bei KOSMOS. Dieses Projekt ist inoffiziell.

## Entwicklung

```bash
npm install
npm run dev       # Entwicklungsserver
npm test          # Typecheck, Lint, Vitest
npm run build     # Build nach dist/
```

Punkteregeln: `src/scoring.ts`, Spielende und Rangliste: `src/game.ts`, Tests: `src/scoring.test.ts`.

## Deployment

Jeder grüne Push auf `main` geht per GitHub Actions auf den OTC-Server. Einrichtung: [docs/DEPLOY.md](docs/DEPLOY.md).
