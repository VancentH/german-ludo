# German Ludo

A browser game on a cross-shaped board. The rules are similar to a classic German cross-and-circle board game, not the two-dice American set. Two to four people can play on one device, or any seat can be a simple computer opponent.

The interface is **English by default**. The header toggle switches between English and Traditional Chinese (zh-TW), and the choice is remembered in `localStorage`.

## Run locally

```bash
npm install
npm test
npm run dev
```

Open [http://127.0.0.1:4317](http://127.0.0.1:4317).

A static build needs no server after `vite build`:

```bash
npm run build
npm run preview
```

Upload the `dist/` folder to any static host.

## How to play

1. Pick 2, 3, or 4 players. With two, you sit opposite each other (red and yellow). Each seat is a person or the computer.
2. Roll the die. If only one pawn can move, it goes by itself. If several can, tap a lit pawn.
3. First visit opens a step-by-step tutorial. Skip it, or open it again with **How to play**.
4. Switch language with the header toggle. Rules in the app follow the same toggle.

## Rules

This is the classic one-die cross race.

- Four colors — red, blue, yellow, green — and four pawns each. Pawns start in the corner waiting circles. Turn order follows the arrows around the table: red, blue, yellow, green. Fewer players simply leave colors out; two players use the opposite seats.
- The shared track has **40 circles**, including the four large colored start circles. Each color has **four goal circles** leading toward the center. Only that color may enter them.
- Roll **one** six-sided die. Move one pawn that many circles. You cannot split the roll. If a move is legal, you must take one.
- A **6** is required to leave the corner, and it **must** be used to bring a pawn out whenever the start circle can take one. The pawn stops on the start circle. Then you roll again. Further 6s keep the turn. There is **no three-sixes penalty**. If a 6 cannot be played, there is no extra roll.
- While pawns are still waiting, a pawn on your own start circle **must** move off as soon as it can. That comes before a capture and before bringing another pawn out.
- When you have **no pawn on the track**, and no goal pawn can still advance, you may roll **up to three times** looking for a 6.
- On the track you may pass other pawns; those circles still count. You may **not land on your own pawn**. One pawn per circle — no stacking and no blockades.
- Landing on an opponent sends that pawn back to its corner, and a capture is **mandatory** when one is legal. **No circle is safe**, including your start circle. A capture does **not** award a 20-space bonus.
- After one full lap, just before your own start circle, the pawn turns into the goal lane. Count each goal circle. The roll must be **exact**. You may **not jump** a pawn already in the goal. Reaching a goal circle does **not** award a 10-space bonus.
- The first player with all four pawns in their goal circles wins.

Order when they overlap: clear your own start circle first, then take a capture, then spend a 6 on bringing a pawn out.

## Tutorial

The tutorial is interactive: it highlights the track, the start circle, the die, and the legal pawn, and it asks you to roll and move on a practice board. It also explains how this board differs from the two-dice American race (enter on a 6 rather than a 5, no safe spaces, no blockades, no 20- or 10-space bonus, no doubles and no three-doubles penalty, exact count to finish).

## Tests

```bash
npm test
```

`src/game/rules.test.ts` covers entering on a 6, captures (including on your own start circle), passing versus landing on your own pawn, the goal’s exact count, no jumping in the goal, mandatory capture, clearing the start circle, spending a 6 on entry, three tries, the extra roll after a 6, and full games played to a winner.

## Layout

- `src/game/rules.ts` — legal moves
- `src/game/match.ts` — turns, extra rolls, three tries
- `src/game/ai.ts` — computer seats
- `src/ui/Board.tsx` — the cross board
- `src/i18n.ts` — zh-TW and English
